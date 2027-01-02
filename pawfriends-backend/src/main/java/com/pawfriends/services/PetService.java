package com.pawfriends.services;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.HashSet;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import com.pawfriends.dto.Forms.PetForm;
import com.pawfriends.dto.PageDto;
import com.pawfriends.dto.PageDto;
import com.pawfriends.models.AdoptionRequest;
import com.pawfriends.models.Category;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;
import com.pawfriends.repositories.AdoptionRequestRepository;
import com.pawfriends.repositories.CategoryRepository;
import com.pawfriends.repositories.FavoriteRepository;
import com.pawfriends.repositories.ListFilters;
import com.pawfriends.repositories.ListFilters;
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

    @Autowired
    private FileStorageService fileStorageService;

    @Autowired
    private PublicLists publicLists;

    // pets the public can see. REVIEW / REJECTED / WITHDRAWN stay hidden.
    public static final List<String> VISIBLE = List.of("AVAILABLE", "ADOPTED");

    // ---- the lists ----
    // Each one answers with the plain list when "page" is null (as before round 3), or with one page
    // (PageDto) when the caller sends ?page=. Both go through the same filters, and both read the pet's
    // type, owner and adopter in the same query (see PetRepository).

    // GET /api/pets. status: AVAILABLE, ADOPTED or ALL (both). Not sent: AVAILABLE for a page, both for the plain list.
    public Object publicPets(Integer page, Integer size, String sort, String q, String category, String city,
            String gender, String petSize, String status) {
        String s = status == null ? "" : status.trim().toUpperCase(Locale.ROOT);
        List<String> statuses = "ADOPTED".equals(s) ? List.of("ADOPTED")
                : "ALL".equals(s) ? VISIBLE
                : "AVAILABLE".equals(s) || page != null ? List.of("AVAILABLE") : VISIBLE;
        return list(ListFilters.pets(statuses, null, q, typeNames(), category, city, gender, petSize), petSort(sort), page, size, true);
    }

    // GET /api/pets/adopted: the newest adoption first
    public Object adoptedPets(Integer page, Integer size) {
        return list(ListFilters.pets(List.of("ADOPTED"), null, null, null, null, null, null, null),
                Sort.by(Sort.Order.desc("adoptedDate"), Sort.Order.desc("id")), page, size, false);
    }

    // GET /api/admin/pets: every pet, any status (status = one exact status, e.g. REVIEW)
    public Object allPetsForAdmin(Integer page, Integer size, String sort, String q, String status) {
        List<String> statuses = status == null || status.isBlank() ? null : List.of(status.trim().toUpperCase(Locale.ROOT));
        return list(ListFilters.pets(statuses, null, q, typeNames(), null, null, null, null), petSort(sort), page, size, true);
    }

    // GET /api/pets/mine
    public Object petsListedBy(User user, Integer page, Integer size) {
        return list(ListFilters.pets(null, user, null, null, null, null, null, null), petSort(null), page, size, true);
    }

    private Object list(Specification<Pet> filter, Sort sort, Integer page, Integer size, boolean requestCounts) {
        if (page == null) {
            List<Pet> pets = petRepository.findAll(filter, sort);
            return requestCounts ? withRequestCounts(pets, false) : pets;
        }
        Page<Pet> found = petRepository.findAll(filter, PageDto.request(page, size, sort));
        if (requestCounts) withRequestCounts(found.getContent(), true);
        return PageDto.of(found);
    }

    // newest (default) | oldest | name
    private static Sort petSort(String sort) {
        if ("oldest".equalsIgnoreCase(sort)) return Sort.by(Sort.Order.asc("id"));
        if ("name".equalsIgnoreCase(sort)) return Sort.by(Sort.Order.asc("name").ignoreCase(), Sort.Order.asc("id"));
        return Sort.by(Sort.Order.desc("id"));
    }

    // the animal types on the site in small letters: [dog, cat, bird ...], for the search words
    private Set<String> typeNames() {
        Set<String> names = new HashSet<>();
        for (Category c : publicLists.categories()) names.add(c.getName().toLowerCase(Locale.ROOT));
        return names;
    }

    public List<String> cities() {
        return publicLists.cities();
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

    // Reads a pet for changing it and locks its row until the transaction ends. Every change to a pet or to
    // its requests starts here, so an edit, a withdraw, an approval and a new request wait for each other.
    private Pet lockPet(Integer id) {
        Pet pet = petRepository.lockById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pet not found"));
        pet.setPendingRequests(adoptionRequestRepository.countByPetAndStatusIn(pet, AdoptionRequestRepository.OPEN));
        return pet;
    }

    // ADMIN adds a pet: it is AVAILABLE straight away
    public Pet addPetAsAdmin(PetForm form) {
        Pet pet = fill(new Pet(), form);
        pet.setStatus("AVAILABLE");
        pet = petRepository.save(pet);
        publicLists.changed();
        return pet;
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
    // - ADOPTED comes only from approving a request, and an adopted pet keeps its status;
    // - a pet with open requests stays AVAILABLE until they are answered (or they would be stuck for ever);
    // - REVIEW -> AVAILABLE / REJECTED is the same as pressing Approve / Reject on the listing: the owner is told.
    @Transactional
    public Pet updatePet(Integer id, PetForm form) {
        Pet pet = lockPet(id);
        String oldStatus = pet.getStatus();
        String newStatus = form.status() == null || form.status().isBlank() ? oldStatus : form.status();
        if (!newStatus.equals(oldStatus)) {
            if ("ADOPTED".equals(oldStatus)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "An adopted pet keeps its status");
            }
            if ("ADOPTED".equals(newStatus)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "A pet becomes Adopted only when you approve an adoption request");
            }
            if (pet.getPendingRequests() > 0) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, people(pet.getPendingRequests()) + " still waiting for an answer about "
                        + pet.getName() + ". Answer their requests first, then change the status.");
            }
        }
        String oldPhoto = pet.getImageUrl();
        fill(pet, form);
        boolean reviewed = "REVIEW".equals(oldStatus) && ("AVAILABLE".equals(newStatus) || "REJECTED".equals(newStatus));
        if (reviewed) {
            review(pet, "AVAILABLE".equals(newStatus), null);
        } else {
            pet.setStatus(newStatus);
            petRepository.save(pet);
        }
        forgetPhoto(oldPhoto, pet);
        publicLists.changed();
        return pet;
    }

    // OWNER edits their own listing: it goes back to the admin for review (PUT /api/pets/{id}/mine).
    // Not while people are waiting for an answer: the listing would be hidden and their requests stuck.
    @Transactional
    public Pet updateMine(Integer id, PetForm form, User user) {
        Pet pet = ownListing(id, user);
        long open = pet.getPendingRequests();
        if (open > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, (open == 1 ? "1 person" : open + " people") + " already asked for "
                    + pet.getName() + ". You can edit after the shelter answers them, or remove the listing.");
        }
        String oldPhoto = pet.getImageUrl();
        fill(pet, form);
        pet.setStatus("REVIEW");
        pet.setReviewNote(null);
        pet = petRepository.save(pet);
        forgetPhoto(oldPhoto, pet);
        publicLists.changed();
        notificationService.notifyAdmins(user.getName() + " changed the listing for " + pet.getName() + ". Please review it.", "/admin/pets");
        return pet;
    }

    private static String people(long n) {
        return n == 1 ? "1 person is" : n + " people are";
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
        publicLists.changed();

        closeOpenRequests(pet, "Sorry, the owner took " + pet.getName() + "'s listing down. Please look at our other pets.",
                pet.getName() + "'s listing was taken down by the owner. Please look at our other pets.", true,
                "Listing taken down", "the owner took <b>" + esc(pet.getName()) + "</b>'s listing down, so your request is closed.");
        pet.setPendingRequests(0);
        return pet;
    }

    // every open request for this pet gets a polite no: saved note, bell message and email. The pet row is already locked.
    private void closeOpenRequests(Pet pet, String note, String bell, boolean linkToRequest, String heading, String emailLine) {
        for (AdoptionRequest r : adoptionRequestRepository.findByPetAndStatusIn(pet, AdoptionRequestRepository.OPEN)) {
            r.setStatus("REJECTED");
            r.setAdminNote(note);
            r.setDecisionDate(LocalDateTime.now());
            adoptionRequestRepository.save(r);
            notificationService.notify(r.getUser(), bell, linkToRequest ? "/my-requests/" + r.getId() : "/pets");
            emailService.sendToUser(r.getUser(), "Update on your request for " + pet.getName(), heading,
                    "<p>Hi " + esc(r.getUser().getName()) + ", " + emailLine + "</p>"
                    + "<p>Many other pets are still waiting. <a href='" + emailService.link("/pets") + "'>See them here</a>.</p>");
        }
    }

    // the user's own listing that can still change (not adopted). The pet row is locked: an approval that is
    // being saved at this very moment finishes first, and then this sees "already adopted".
    private Pet ownListing(Integer id, User user) {
        Pet pet = lockPet(id);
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
        Pet pet = lockPet(id);
        if (!"REVIEW".equals(pet.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This pet is not waiting for review");
        }
        return review(pet, approve, note);
    }

    // the one place where a listing goes live or is turned down: saves it and tells the owner
    private Pet review(Pet pet, boolean approve, String note) {
        pet.setStatus(approve ? "AVAILABLE" : "REJECTED");
        pet.setReviewNote(approve || note == null || note.isBlank() ? null : note.trim());
        petRepository.save(pet);
        publicLists.changed();
        User owner = pet.getPostedBy();
        if (owner != null) {
            String reason = pet.getReviewNote() == null ? "" : " Reason: " + pet.getReviewNote();
            notificationService.notify(owner,
                    approve ? "Your listing for " + pet.getName() + " is now live!" : "Your listing for " + pet.getName() + " was not accepted." + reason,
                    "/my-pets");
            emailService.sendToUser(owner,
                    approve ? pet.getName() + " is now live on Animal Haven" : "Your listing for " + pet.getName() + " was not accepted",
                    approve ? "Your listing is live" : "Listing not accepted",
                    "<p>Hi " + esc(owner.getName()) + ", "
                    + (approve ? "<b>" + esc(pet.getName()) + "</b> is now on the Animal Haven website. We will tell you when someone asks to adopt."
                               : "your listing for <b>" + esc(pet.getName()) + "</b> was not accepted."
                                 + (pet.getReviewNote() == null ? "" : "</p><p>Reason: " + esc(pet.getReviewNote())))
                    + "</p><p><a href='" + emailService.link("/my-pets") + "'>Open My Pets</a></p>");
        }
        return pet;
    }

    // ADMIN deletes a pet. People who were waiting for an answer are told first (bell + email), then the rows go.
    @Transactional
    public void deletePet(Integer id) {
        Pet pet = lockPet(id);
        if ("ADOPTED".equals(pet.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Adopted pets keep their history and can't be deleted");
        }
        closeOpenRequests(pet, "The listing for " + pet.getName() + " was removed.",
                "The listing for " + pet.getName() + " was removed, so your request is closed. Please look at our other pets.", false,
                "Listing removed", "the listing for <b>" + esc(pet.getName()) + "</b> was removed, so your request is closed.");
        // remove the rows that point to this pet first
        adoptionRequestRepository.deleteAll(adoptionRequestRepository.findByPet(pet));
        favoriteRepository.deleteAll(favoriteRepository.findByPet(pet));
        storyRepository.deleteAll(storyRepository.findByPet(pet));
        String photo = pet.getImageUrl();
        petRepository.delete(pet);
        publicLists.changed();
        pet.setImageUrl(null);
        forgetPhoto(photo, pet);
    }

    // A photo that was replaced or removed: once the change is saved, the old file is deleted from the
    // uploads folder (unless another pet still shows it), so a photo uploaded by mistake really goes away.
    private void forgetPhoto(String oldUrl, Pet pet) {
        if (oldUrl == null || oldUrl.equals(pet.getImageUrl()) || !oldUrl.startsWith("/uploads/")) return;
        if (petRepository.countByImageUrl(oldUrl) > 0) return;
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    fileStorageService.delete(oldUrl);
                }
            });
        } else {
            fileStorageService.delete(oldUrl);
        }
    }

    public List<Category> categories() {
        return publicLists.categories();
    }

    // Numbers for the home page and the admin dashboard.
    // Everyone gets: pets, available, adopted, stories, perCategory (only pets the public can see).
    // Only the admin also gets: review, pendingRequests, visitRequests, approvedRequests, upcomingVisits.
    public Map<String, Object> stats(boolean admin) {
        Map<String, Object> m = new HashMap<>(publicLists.stats());     // the public part comes from the cache
        if (admin) {
            Map<String, Long> pets = new HashMap<>();
            for (Object[] row : petRepository.countPerStatus()) pets.put((String) row[0], (Long) row[1]);
            Map<String, Long> requests = new HashMap<>();
            for (Object[] row : adoptionRequestRepository.countPerStatus()) requests.put((String) row[0], (Long) row[1]);
            m.put("review", pets.getOrDefault("REVIEW", 0L));
            m.put("pendingRequests", requests.getOrDefault("PENDING", 0L));
            m.put("visitRequests", requests.getOrDefault("VISIT", 0L));
            m.put("approvedRequests", requests.getOrDefault("APPROVED", 0L));
            m.put("upcomingVisits", adoptionRequestRepository.countByStatusAndVisitDateAfter("VISIT", LocalDateTime.now()));
        }
        return m;
    }

    // Copies the form onto the pet. Photo: no "imageUrl" in the form = keep the photo; an empty one = remove it.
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
        if (form.imageUrl() != null) {
            pet.setImageUrl(form.imageUrl().isBlank() ? null : form.imageUrl());
        }
        pet.setCategory(category);
        return pet;
    }

    // fills "pendingRequests" (PENDING + VISIT) so React can show "Already requested by 2 people"
    // onlyThese = true: count only for the pets given (one page); false: one grouped query for every pet
    private List<Pet> withRequestCounts(List<Pet> pets, boolean onlyThese) {
        Map<Integer, Long> counts = new HashMap<>();
        if (pets.isEmpty()) return pets;
        List<Object[]> rows = onlyThese ? adoptionRequestRepository.countPendingFor(pets.stream().map(Pet::getId).toList())
                : adoptionRequestRepository.countPendingPerPet();
        for (Object[] row : rows) {
            counts.put((Integer) row[0], (Long) row[1]);
        }
        pets.forEach(p -> p.setPendingRequests(counts.getOrDefault(p.getId(), 0L)));
        return pets;
    }
}
