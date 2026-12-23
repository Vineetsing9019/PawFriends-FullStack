package com.pawfriends.services;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.pawfriends.dto.Forms.PetForm;
import com.pawfriends.models.AdoptionRequest;
import com.pawfriends.models.Category;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;
import com.pawfriends.repositories.AdoptionRequestRepository;
import com.pawfriends.repositories.CategoryRepository;
import com.pawfriends.repositories.FavoriteRepository;
import com.pawfriends.repositories.PetRepository;
import com.pawfriends.repositories.StoryRepository;

import static com.pawfriends.services.EmailService.esc;

@Service
public class PetService {

    // listings the public never sees: waiting for review, not accepted, or taken down by the owner
    public static final List<String> HIDDEN = List.of("REVIEW", "REJECTED", "WITHDRAWN");

    @Autowired
    private PetRepository petRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private AdoptionRequestRepository adoptionRequestRepository;

    @Autowired
    private FavoriteRepository favoriteRepository;

    @Autowired
    private StoryRepository storyRepository;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private EmailService emailService;

    // pets people can see: AVAILABLE (and ADOPTED, on their own page). REVIEW/REJECTED/WITHDRAWN stay hidden.
    public List<Pet> publicPets() {
        return withRequestCounts(petRepository.findByStatusNotInOrderByIdDesc(HIDDEN));
    }

    public List<Pet> adoptedPets() {
        return petRepository.findByStatusOrderByAdoptedDateDesc("ADOPTED");
    }

    public List<Pet> allPetsForAdmin() {
        return withRequestCounts(petRepository.findAll(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "id")));   // newest first
    }

    public List<Pet> petsListedBy(User user) {
        return withRequestCounts(petRepository.findByPostedByOrderByIdDesc(user));
    }

    // any pet, for the code inside the app (no visibility check)
    public Pet getPet(Integer id) {
        Pet pet = petRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pet not found"));
        pet.setPendingRequests(adoptionRequestRepository.countByPetAndStatusIn(pet, AdoptionRequestRepository.OPEN));
        return pet;
    }

    public static boolean isOwner(Pet pet, User user) {
        return user != null && pet.getPostedBy() != null && pet.getPostedBy().getId().equals(user.getId());
    }

    // hidden listings are only for their owner and the admin
    public static boolean canSee(Pet pet, User viewer) {
        if (!HIDDEN.contains(pet.getStatus())) return true;
        return viewer != null && ("ROLE_ADMIN".equals(viewer.getRole()) || isOwner(pet, viewer));
    }

    // GET /api/pets/{id}: a hidden listing answers 404 as if it did not exist
    public Pet getVisiblePet(Integer id, User viewer) {
        Pet pet = getPet(id);
        if (!canSee(pet, viewer)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Pet not found");
        }
        return pet;
    }

    // ADMIN adds a pet: it is AVAILABLE straight away
    public Pet addPetAsAdmin(PetForm form) {
        Pet pet = fill(new Pet(), form);
        pet.setStatus("AVAILABLE");
        return petRepository.save(pet);
    }

    // USER lists a pet (rehoming): it waits for the admin (REVIEW)
    @Transactional
    public Pet addPetAsUser(PetForm form, User user) {
        Pet pet = fill(new Pet(), form);
        pet.setStatus("REVIEW");
        pet.setPostedBy(user);
        pet = petRepository.save(pet);
        notificationService.notifyAdmins(user.getName() + " listed a new pet for rehoming: " + pet.getName(), "/admin/pets");
        return pet;
    }

    // ADMIN edits a pet. The status can only move between the safe values:
    // ADOPTED comes only from approving a request, and an adopted pet keeps its status.
    @Transactional
    public Pet updatePet(Integer id, PetForm form) {
        Pet pet = getPet(id);
        String newStatus = form.status() == null || form.status().isBlank() ? pet.getStatus() : form.status();
        if (!newStatus.equals(pet.getStatus())) {
            if ("ADOPTED".equals(pet.getStatus())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "An adopted pet keeps its status");
            }
            if ("ADOPTED".equals(newStatus)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "A pet becomes Adopted only when you approve an adoption request");
            }
        }
        fill(pet, form);
        pet.setStatus(newStatus);
        return petRepository.save(pet);
    }

    // OWNER edits their own listing: it goes back to the admin for review (PUT /api/pets/{id}/mine)
    @Transactional
    public Pet updateMine(Integer id, PetForm form, User user) {
        Pet pet = ownListing(id, user);
        fill(pet, form);
        pet.setStatus("REVIEW");
        pet.setReviewNote(null);
        pet = petRepository.save(pet);
        notificationService.notifyAdmins(user.getName() + " changed the listing for " + pet.getName() + ". Please review it.", "/admin/pets");
        return pet;
    }

    // OWNER takes the listing down (PUT /api/pets/{id}/withdraw): open requests get a polite no
    @Transactional
    public Pet withdraw(Integer id, User user) {
        Pet pet = ownListing(id, user);
        if ("WITHDRAWN".equals(pet.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This listing is already withdrawn");
        }
        pet.setStatus("WITHDRAWN");
        petRepository.save(pet);

        for (AdoptionRequest r : adoptionRequestRepository.findByPetAndStatusIn(pet, AdoptionRequestRepository.OPEN)) {
            r.setStatus("REJECTED");
            r.setAdminNote("Sorry, the owner took " + pet.getName() + "'s listing down. Please look at our other pets.");
            r.setDecisionDate(LocalDateTime.now());
            adoptionRequestRepository.save(r);
            notificationService.notify(r.getUser(), pet.getName() + "'s listing was taken down by the owner. Please look at our other pets.", "/my-requests/" + r.getId());
            emailService.sendToUser(r.getUser(), "Update on your request for " + pet.getName(), "Listing taken down",
                    "<p>Hi " + esc(r.getUser().getName()) + ", the owner took <b>" + esc(pet.getName()) + "</b>'s listing down, so your request is closed.</p>"
                    + "<p>Many other pets are still waiting. <a href='" + emailService.link("/pets") + "'>See them here</a>.</p>");
        }
        pet.setPendingRequests(0);
        return pet;
    }

    // the user's own listing that can still change (not adopted)
    private Pet ownListing(Integer id, User user) {
        Pet pet = getPet(id);
        if (!isOwner(pet, user)) {
            // someone else's pet: answer as if it does not exist
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Pet not found");
        }
        if ("ADOPTED".equals(pet.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, pet.getName() + " is already adopted, so the listing can't change");
        }
        return pet;
    }

    // ADMIN approves or rejects a pet listed by a user (reject may carry a reason: reviewNote)
    @Transactional
    public Pet reviewListing(Integer id, boolean approve, String note) {
        Pet pet = getPet(id);
        if (!"REVIEW".equals(pet.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This pet is not waiting for review");
        }
        pet.setStatus(approve ? "AVAILABLE" : "REJECTED");
        pet.setReviewNote(approve || note == null || note.isBlank() ? null : note.trim());
        petRepository.save(pet);
        User owner = pet.getPostedBy();
        if (owner != null) {
            String reason = pet.getReviewNote() == null ? "" : " Reason: " + pet.getReviewNote();
            notificationService.notify(owner,
                    approve ? "Your listing for " + pet.getName() + " is now live!" : "Your listing for " + pet.getName() + " was not accepted." + reason,
                    "/my-pets");
            emailService.sendToUser(owner,
                    approve ? pet.getName() + " is now live on Paw Friends" : "Your listing for " + pet.getName() + " was not accepted",
                    approve ? "Your listing is live" : "Listing not accepted",
                    "<p>Hi " + esc(owner.getName()) + ", "
                    + (approve ? "<b>" + esc(pet.getName()) + "</b> is now on the Paw Friends website. We will tell you when someone asks to adopt."
                               : "your listing for <b>" + esc(pet.getName()) + "</b> was not accepted."
                                 + (pet.getReviewNote() == null ? "" : "</p><p>Reason: " + esc(pet.getReviewNote())))
                    + "</p><p><a href='" + emailService.link("/my-pets") + "'>Open My Pets</a></p>");
        }
        return pet;
    }

    @Transactional
    public void deletePet(Integer id) {
        Pet pet = getPet(id);
        if ("ADOPTED".equals(pet.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Adopted pets keep their history and can't be deleted");
        }
        // remove the rows that point to this pet first
        adoptionRequestRepository.deleteAll(adoptionRequestRepository.findByPet(pet));
        favoriteRepository.deleteAll(favoriteRepository.findByPet(pet));
        storyRepository.deleteAll(storyRepository.findByPet(pet));
        petRepository.delete(pet);
    }

    public List<Category> categories() {
        return categoryRepository.findAll();
    }

    // numbers for the home page and the admin dashboard
    public Map<String, Object> stats() {
        // three grouped queries in place of one count per status and per category
        Map<String, Long> pets = new HashMap<>();
        for (Object[] row : petRepository.countPerStatus()) pets.put((String) row[0], (Long) row[1]);
        Map<String, Long> requests = new HashMap<>();
        for (Object[] row : adoptionRequestRepository.countPerStatus()) requests.put((String) row[0], (Long) row[1]);

        Map<String, Object> m = new HashMap<>();
        long available = pets.getOrDefault("AVAILABLE", 0L);
        long adopted = pets.getOrDefault("ADOPTED", 0L);
        m.put("pets", available + adopted);   // only pets the public can see
        m.put("available", available);
        m.put("adopted", adopted);
        m.put("review", pets.getOrDefault("REVIEW", 0L));
        m.put("pendingRequests", requests.getOrDefault("PENDING", 0L));
        m.put("visitRequests", requests.getOrDefault("VISIT", 0L));
        m.put("approvedRequests", requests.getOrDefault("APPROVED", 0L));
        m.put("stories", storyRepository.count());
        Map<String, Long> perCategory = new HashMap<>();   // same pets as "pets" above, so the chart adds up to the total
        for (Object[] row : petRepository.countVisiblePerCategory()) perCategory.put((String) row[0], (Long) row[1]);
        m.put("perCategory", perCategory);
        return m;
    }

    private Pet fill(Pet pet, PetForm form) {
        Category category = categoryRepository.findById(form.categoryId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please choose a category"));
        pet.setName(form.name().trim());
        pet.setBreed(form.breed());
        pet.setAge(form.age());
        pet.setGender(form.gender());
        pet.setSize(form.size());
        pet.setColor(form.color());
        pet.setVaccinated(Boolean.TRUE.equals(form.vaccinated()));
        pet.setNeutered(Boolean.TRUE.equals(form.neutered()));
        pet.setCity(form.city());
        pet.setDescription(form.description());
        pet.setHealthNotes(form.healthNotes());
        if (form.imageUrl() != null && !form.imageUrl().isBlank()) {
            pet.setImageUrl(form.imageUrl());
        }
        pet.setCategory(category);
        return pet;
    }

    // fills "pendingRequests" (PENDING + VISIT) so React can show "Already requested by 2 people"
    private List<Pet> withRequestCounts(List<Pet> pets) {
        Map<Integer, Long> counts = new HashMap<>();
        for (Object[] row : adoptionRequestRepository.countPendingPerPet()) {
            counts.put((Integer) row[0], (Long) row[1]);
        }
        pets.forEach(p -> p.setPendingRequests(counts.getOrDefault(p.getId(), 0L)));
        return pets;
    }
}
