package com.pawfriends.services;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.pawfriends.dto.Forms.PetForm;
import com.pawfriends.models.Category;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;
import com.pawfriends.repositories.AdoptionRequestRepository;
import com.pawfriends.repositories.CategoryRepository;
import com.pawfriends.repositories.FavoriteRepository;
import com.pawfriends.repositories.PetRepository;
import com.pawfriends.repositories.StoryRepository;

@Service
public class PetService {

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

    // pets people can see: AVAILABLE (and ADOPTED, on their own page). REVIEW/REJECTED stay hidden.
    public List<Pet> publicPets() {
        return withRequestCounts(petRepository.findByStatusNotInOrderByIdDesc(List.of("REVIEW", "REJECTED")));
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

    public Pet getPet(Integer id) {
        Pet pet = petRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pet not found"));
        pet.setPendingRequests(adoptionRequestRepository.findByPetAndStatus(pet, "PENDING").size());
        return pet;
    }

    // ADMIN adds a pet: it is AVAILABLE straight away
    public Pet addPetAsAdmin(PetForm form) {
        Pet pet = fill(new Pet(), form);
        pet.setStatus("AVAILABLE");
        return petRepository.save(pet);
    }

    // USER lists a pet (rehoming): it waits for the admin (REVIEW)
    public Pet addPetAsUser(PetForm form, User user) {
        Pet pet = fill(new Pet(), form);
        pet.setStatus("REVIEW");
        pet.setPostedBy(user);
        pet = petRepository.save(pet);
        notificationService.notifyAdmins(user.getName() + " listed a new pet for rehoming: " + pet.getName(), "/admin/pets");
        return pet;
    }

    public Pet updatePet(Integer id, PetForm form) {
        Pet pet = getPet(id);
        fill(pet, form);
        if (form.status() != null && !form.status().isBlank()) {
            pet.setStatus(form.status());
        }
        return petRepository.save(pet);
    }

    // ADMIN approves or rejects a pet listed by a user
    public Pet reviewListing(Integer id, boolean approve) {
        Pet pet = getPet(id);
        if (!"REVIEW".equals(pet.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This pet is not waiting for review");
        }
        pet.setStatus(approve ? "AVAILABLE" : "REJECTED");
        petRepository.save(pet);
        if (pet.getPostedBy() != null) {
            notificationService.notify(pet.getPostedBy(),
                    approve ? "Your listing for " + pet.getName() + " is now live!" : "Your listing for " + pet.getName() + " was not accepted.",
                    "/my-pets");
        }
        return pet;
    }

    public void deletePet(Integer id) {
        Pet pet = getPet(id);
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
        Map<String, Object> m = new HashMap<>();
        m.put("pets", petRepository.countByStatus("AVAILABLE") + petRepository.countByStatus("ADOPTED"));   // only pets the public can see
        m.put("available", petRepository.countByStatus("AVAILABLE"));
        m.put("adopted", petRepository.countByStatus("ADOPTED"));
        m.put("review", petRepository.countByStatus("REVIEW"));
        m.put("pendingRequests", adoptionRequestRepository.countByStatus("PENDING"));
        m.put("approvedRequests", adoptionRequestRepository.countByStatus("APPROVED"));
        m.put("stories", storyRepository.count());
        Map<String, Long> perCategory = new HashMap<>();
        for (Category c : categoryRepository.findAll()) {
            long n = petRepository.countByCategory(c);
            if (n > 0) perCategory.put(c.getName(), n);   // hide types with no pets yet
        }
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

    // fills "pendingRequests" so React can show "Already requested by 2 people"
    private List<Pet> withRequestCounts(List<Pet> pets) {
        Map<Integer, Long> counts = new HashMap<>();
        for (Object[] row : adoptionRequestRepository.countPendingPerPet()) {
            counts.put((Integer) row[0], (Long) row[1]);
        }
        pets.forEach(p -> p.setPendingRequests(counts.getOrDefault(p.getId(), 0L)));
        return pets;
    }
}
