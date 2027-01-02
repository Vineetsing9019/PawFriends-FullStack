package com.pawfriends.controllers;

import java.util.List;
import java.util.Map;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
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
import com.pawfriends.dto.Forms.VisitForm;
import com.pawfriends.dto.PageDto;
import com.pawfriends.models.AdoptionRequest;
import com.pawfriends.models.Category;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;
import com.pawfriends.repositories.CategoryRepository;
import com.pawfriends.repositories.ListFilters;
import com.pawfriends.repositories.PetRepository;
import com.pawfriends.repositories.UserRepository;
import com.pawfriends.services.AdoptionService;
import com.pawfriends.services.ContactService;
import com.pawfriends.services.PetService;
import com.pawfriends.services.PublicLists;
import com.pawfriends.services.StoryService;

import jakarta.validation.Valid;

// /api/admin/... : only ROLE_ADMIN (see SecurityConfig)
@Tag(name = "Admin", description = "Admin only (ROLE_ADMIN): pets, listings, requests, users, categories, messages, stories")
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

    @Autowired
    private PetRepository petRepository;

    @Autowired
    private PublicLists publicLists;

    // ---- pets ----

    @Operation(summary = "List all pets. Optional: page, size, sort (newest, oldest, name), q (search words), status")
    @GetMapping("/pets")
    public Object pets(@RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String sort, @RequestParam(required = false) String q,
            @RequestParam(required = false) String status) {
        return petService.allPetsForAdmin(page, size, sort, q, status);
    }

    @Operation(summary = "Add a pet")
    @PostMapping("/pets")
    public Pet add(@Valid @RequestBody PetForm form) {
        return petService.addPetAsAdmin(form);
    }

    @Operation(summary = "Edit a pet")
    @PutMapping("/pets/{id}")
    public Pet update(@PathVariable Integer id, @Valid @RequestBody PetForm form) {
        return petService.updatePet(id, form);
    }

    @Operation(summary = "Approve a pet listed by a user")
    @PutMapping("/pets/{id}/approve")
    public Pet approveListing(@PathVariable Integer id) {
        return petService.reviewListing(id, true, null);
    }

    @Operation(summary = "Reject a pet listed by a user (optional body {\"note\": reason}, saved as reviewNote)")
    @PutMapping("/pets/{id}/reject")
    public Pet rejectListing(@PathVariable Integer id, @Valid @RequestBody(required = false) DecisionForm form) {
        return petService.reviewListing(id, false, form == null ? null : form.note());
    }

    @Operation(summary = "Delete a pet")
    @DeleteMapping("/pets/{id}")
    public Map<String, String> delete(@PathVariable Integer id) {
        petService.deletePet(id);
        return Map.of("message", "Pet deleted");
    }

    // ---- adoption requests ----

    @Operation(summary = "List adoption requests. Optional: status, page, size, sort (newest, oldest, visit), q (pet or requester name). "
            + "Without sort, status=VISIT comes in visit order")
    @GetMapping("/requests")
    public Object requests(@RequestParam(required = false) String status, @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size, @RequestParam(required = false) String sort,
            @RequestParam(required = false) String q) {
        return adoptionService.allRequests(page, size, sort, status, q);
    }

    @Operation(summary = "How many adoption requests in each status, 0 included (tab badges)")
    @GetMapping("/requests/counts")
    public Map<String, Long> requestCounts() {
        return adoptionService.requestCounts();
    }

    @Operation(summary = "One adoption request")
    @GetMapping("/requests/{id}")
    public AdoptionRequest request(@PathVariable Integer id) {
        return adoptionService.adminRequest(id);
    }

    @Operation(summary = "Book or move a meet-and-greet (PENDING or VISIT -> VISIT); the pet stays AVAILABLE")
    @PutMapping("/requests/{id}/visit")
    public AdoptionRequest visit(@PathVariable Integer id, @Valid @RequestBody VisitForm form) {
        return adoptionService.scheduleVisit(id, form.visitDate(), form.visitPlace(), form.note());
    }

    @Operation(summary = "Approve a request (PENDING or VISIT): pet becomes ADOPTED, other open requests are rejected")
    @PutMapping("/requests/{id}/approve")
    public AdoptionRequest approve(@PathVariable Integer id, @Valid @RequestBody(required = false) DecisionForm form) {
        return adoptionService.approve(id, form == null ? null : form.note());
    }

    @Operation(summary = "Reject an adoption request")
    @PutMapping("/requests/{id}/reject")
    public AdoptionRequest reject(@PathVariable Integer id, @Valid @RequestBody(required = false) DecisionForm form) {
        return adoptionService.reject(id, form == null ? null : form.note());
    }

    // ---- users ----

    @Operation(summary = "List users. Optional: page, size, q (name, email, city or phone)")
    @GetMapping("/users")
    public Object users(@RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String q) {
        Sort byId = Sort.by(Sort.Order.asc("id"));
        if (page == null) return userRepository.findAll(ListFilters.users(q), byId);
        return PageDto.of(userRepository.findAll(ListFilters.users(q), PageDto.request(page, size, byId)));
    }

    @Operation(summary = "Block or unblock a user (blocking also rejects their open requests)")
    @PutMapping("/users/{id}/toggle-active")
    public User toggleActive(@PathVariable Integer id) {
        return adoptionService.toggleActive(id);
    }

    // ---- categories ----

    @Operation(summary = "Add a category")
    @PostMapping("/categories")
    public Category addCategory(@Valid @RequestBody CategoryForm form) {
        if (categoryRepository.findByNameIgnoreCase(form.name().trim()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This category already exists");
        }
        Category c = new Category();
        c.setName(form.name().trim());
        c.setIcon(form.icon());
        c.setDescription(form.description());
        c = categoryRepository.save(c);
        publicLists.changed();
        return c;
    }

    @Operation(summary = "Edit a category")
    @PutMapping("/categories/{id}")
    public Category updateCategory(@PathVariable Integer id, @Valid @RequestBody CategoryForm form) {
        Category c = categoryRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));
        categoryRepository.findByNameIgnoreCase(form.name().trim()).ifPresent(other -> {
            if (!other.getId().equals(id)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Another category already has this name");
            }
        });
        c.setName(form.name().trim());
        c.setIcon(form.icon());
        c.setDescription(form.description());
        c = categoryRepository.save(c);
        publicLists.changed();
        return c;
    }

    @Operation(summary = "Delete a category (only when no pets use it)")
    @DeleteMapping("/categories/{id}")
    public Map<String, String> deleteCategory(@PathVariable Integer id) {
        Category c = categoryRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));
        long pets = petRepository.countByCategory(c);
        if (pets > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This category still has " + pets + " pet" + (pets == 1 ? "" : "s") + ". Move or remove them first.");
        }
        categoryRepository.delete(c);
        publicLists.changed();
        return Map.of("message", "Category deleted");
    }

    // ---- contact messages ----

    @Operation(summary = "List contact messages (optional page, size)")
    @GetMapping("/messages")
    public Object messages(@RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return contactService.all(page, size);
    }

    @Operation(summary = "Mark a message as seen")
    @PutMapping("/messages/{id}/seen")
    public Map<String, String> seen(@PathVariable Integer id) {
        contactService.markSeen(id);
        return Map.of("message", "ok");
    }

    @Operation(summary = "Delete a message")
    @DeleteMapping("/messages/{id}")
    public Map<String, String> deleteMessage(@PathVariable Integer id) {
        contactService.delete(id);
        return Map.of("message", "Message deleted");
    }

    @Operation(summary = "Delete a story")
    @DeleteMapping("/stories/{id}")
    public Map<String, String> deleteStory(@PathVariable Integer id) {
        storyService.delete(id);
        return Map.of("message", "Story deleted");
    }
}
