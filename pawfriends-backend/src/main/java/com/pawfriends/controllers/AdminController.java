package com.pawfriends.controllers;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.pawfriends.dto.Forms.CategoryForm;
import com.pawfriends.dto.Forms.DecisionForm;
import com.pawfriends.dto.Forms.PetForm;
import com.pawfriends.models.AdoptionRequest;
import com.pawfriends.models.Category;
import com.pawfriends.models.ContactMessage;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;
import com.pawfriends.repositories.CategoryRepository;
import com.pawfriends.repositories.UserRepository;
import com.pawfriends.services.AdoptionService;
import com.pawfriends.services.ContactService;
import com.pawfriends.services.PetService;
import com.pawfriends.services.StoryService;

import jakarta.validation.Valid;

// /api/admin/... : only ROLE_ADMIN (see SecurityConfig)
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    @Autowired
    private PetService petService;

    @Autowired
    private AdoptionService adoptionService;

    @Autowired
    private ContactService contactService;

    @Autowired
    private StoryService storyService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    // ---- pets ----

    @GetMapping("/pets")
    public List<Pet> pets() {
        return petService.allPetsForAdmin();
    }

    @PostMapping("/pets")
    public Pet add(@Valid @RequestBody PetForm form) {
        return petService.addPetAsAdmin(form);
    }

    @PutMapping("/pets/{id}")
    public Pet update(@PathVariable Integer id, @Valid @RequestBody PetForm form) {
        return petService.updatePet(id, form);
    }

    @PutMapping("/pets/{id}/approve")
    public Pet approveListing(@PathVariable Integer id) {
        return petService.reviewListing(id, true);
    }

    @PutMapping("/pets/{id}/reject")
    public Pet rejectListing(@PathVariable Integer id) {
        return petService.reviewListing(id, false);
    }

    @DeleteMapping("/pets/{id}")
    public Map<String, String> delete(@PathVariable Integer id) {
        petService.deletePet(id);
        return Map.of("message", "Pet deleted");
    }

    // ---- adoption requests ----

    @GetMapping("/requests")
    public List<AdoptionRequest> requests(@RequestParam(required = false) String status) {
        return adoptionService.allRequests(status);
    }

    @PutMapping("/requests/{id}/approve")
    public AdoptionRequest approve(@PathVariable Integer id, @Valid @RequestBody(required = false) DecisionForm form) {
        return adoptionService.approve(id, form == null ? null : form.note());
    }

    @PutMapping("/requests/{id}/reject")
    public AdoptionRequest reject(@PathVariable Integer id, @Valid @RequestBody(required = false) DecisionForm form) {
        return adoptionService.reject(id, form == null ? null : form.note());
    }

    // ---- users ----

    @GetMapping("/users")
    public List<User> users() {
        return userRepository.findAll();
    }

    @PutMapping("/users/{id}/toggle-active")
    public User toggleActive(@PathVariable Integer id) {
        User u = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        if ("ROLE_ADMIN".equals(u.getRole())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "An admin cannot be blocked");
        }
        u.setActive(!u.isActive());
        return userRepository.save(u);
    }

    // ---- categories ----

    @PostMapping("/categories")
    public Category addCategory(@Valid @RequestBody CategoryForm form) {
        if (categoryRepository.findByNameIgnoreCase(form.name()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This category already exists");
        }
        Category c = new Category();
        c.setName(form.name().trim());
        c.setIcon(form.icon());
        c.setDescription(form.description());
        return categoryRepository.save(c);
    }

    @PutMapping("/categories/{id}")
    public Category updateCategory(@PathVariable Integer id, @Valid @RequestBody CategoryForm form) {
        Category c = categoryRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));
        c.setName(form.name().trim());
        c.setIcon(form.icon());
        c.setDescription(form.description());
        return categoryRepository.save(c);
    }

    // ---- contact messages ----

    @GetMapping("/messages")
    public List<ContactMessage> messages() {
        return contactService.all();
    }

    @PutMapping("/messages/{id}/seen")
    public Map<String, String> seen(@PathVariable Integer id) {
        contactService.markSeen(id);
        return Map.of("message", "ok");
    }

    @DeleteMapping("/messages/{id}")
    public Map<String, String> deleteMessage(@PathVariable Integer id) {
        contactService.delete(id);
        return Map.of("message", "Message deleted");
    }

    @DeleteMapping("/stories/{id}")
    public Map<String, String> deleteStory(@PathVariable Integer id) {
        storyService.delete(id);
        return Map.of("message", "Story deleted");
    }
}
