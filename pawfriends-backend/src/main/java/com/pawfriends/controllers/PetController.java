package com.pawfriends.controllers;

import java.security.Principal;
import java.util.List;
import java.util.Map;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.pawfriends.dto.Forms.PetForm;
import com.pawfriends.models.Category;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;
import com.pawfriends.repositories.UserRepository;
import com.pawfriends.services.AuthService;
import com.pawfriends.services.FileStorageService;
import com.pawfriends.services.PetService;

import jakarta.validation.Valid;

// /api/pets ... : everything about pets that a visitor or a user can do
@Tag(name = "Pets", description = "Browse pets, list a pet for rehoming, edit or withdraw my listing, upload a photo")
@RestController
@RequestMapping("/api")
public class PetController {

    @Autowired
    private PetService petService;

    @Autowired
    private AuthService authService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private FileStorageService fileStorageService;

    @Operation(summary = "Pets open for adoption")
    @GetMapping("/pets")
    public List<Pet> pets() {
        return petService.publicPets();
    }

    @Operation(summary = "Adopted pets")
    @GetMapping("/pets/adopted")
    public List<Pet> adopted() {
        return petService.adoptedPets();
    }

    // pets the logged-in user listed for rehoming
    @Operation(summary = "Pets I listed for rehoming")
    @GetMapping("/pets/mine")
    public List<Pet> mine(Principal principal) {
        return petService.petsListedBy(authService.findUser(principal.getName()));
    }

    // a listing waiting for review, rejected or withdrawn answers 404, except to its owner and the admin
    @Operation(summary = "Pet details")
    @GetMapping("/pets/{id}")
    public Pet pet(@PathVariable Integer id, Principal principal) {
        User viewer = principal == null ? null : userRepository.findByEmailIgnoreCase(principal.getName()).orElse(null);
        return petService.getVisiblePet(id, viewer);
    }

    // a user lists their own pet for rehoming (goes to admin review)
    @Operation(summary = "List my pet for rehoming (admin reviews it first)")
    @PostMapping("/pets")
    public Pet listPet(@Valid @RequestBody PetForm form, Principal principal) {
        return petService.addPetAsUser(form, authService.findUser(principal.getName()));
    }

    @Operation(summary = "Edit my listing (owner only, not after adoption): it goes back to review")
    @PutMapping("/pets/{id}/mine")
    public Pet updateMine(@PathVariable Integer id, @Valid @RequestBody PetForm form, Principal principal) {
        return petService.updateMine(id, form, authService.findUser(principal.getName()));
    }

    @Operation(summary = "Withdraw my listing (owner only, not after adoption): open requests are closed")
    @PutMapping("/pets/{id}/withdraw")
    public Pet withdraw(@PathVariable Integer id, Principal principal) {
        return petService.withdraw(id, authService.findUser(principal.getName()));
    }

    // photo upload: returns { "url": "/uploads/xyz.jpg" } to put in the pet form
    @Operation(summary = "Upload a pet photo (JPG, PNG or WEBP, max 5 MB)")
    @PostMapping("/upload")
    public Map<String, String> upload(@RequestParam("file") MultipartFile file) {
        return Map.of("url", fileStorageService.save(file));
    }

    @Operation(summary = "Pet categories")
    @GetMapping("/categories")
    public List<Category> categories() {
        return petService.categories();
    }

    @Operation(summary = "Public counts for the home page")
    @GetMapping("/stats")
    public Map<String, Object> stats() {
        return petService.stats();
    }
}
