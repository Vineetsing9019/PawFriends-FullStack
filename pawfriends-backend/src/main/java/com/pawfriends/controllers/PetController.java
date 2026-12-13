package com.pawfriends.controllers;

import java.security.Principal;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.pawfriends.dto.Forms.PetForm;
import com.pawfriends.models.Category;
import com.pawfriends.models.Pet;
import com.pawfriends.services.AuthService;
import com.pawfriends.services.FileStorageService;
import com.pawfriends.services.PetService;

import jakarta.validation.Valid;

// /api/pets ... : everything about pets that a visitor or a user can do
@RestController
@RequestMapping("/api")
public class PetController {

    @Autowired
    private PetService petService;

    @Autowired
    private AuthService authService;

    @Autowired
    private FileStorageService fileStorageService;

    @GetMapping("/pets")
    public List<Pet> pets() {
        return petService.publicPets();
    }

    @GetMapping("/pets/adopted")
    public List<Pet> adopted() {
        return petService.adoptedPets();
    }

    // pets the logged-in user listed for rehoming
    @GetMapping("/pets/mine")
    public List<Pet> mine(Principal principal) {
        return petService.petsListedBy(authService.findUser(principal.getName()));
    }

    @GetMapping("/pets/{id}")
    public Pet pet(@PathVariable Integer id) {
        return petService.getPet(id);
    }

    // a user lists their own pet for rehoming (goes to admin review)
    @PostMapping("/pets")
    public Pet listPet(@Valid @RequestBody PetForm form, Principal principal) {
        return petService.addPetAsUser(form, authService.findUser(principal.getName()));
    }

    // photo upload: returns { "url": "/uploads/xyz.jpg" } to put in the pet form
    @PostMapping("/upload")
    public Map<String, String> upload(@RequestParam("file") MultipartFile file) {
        return Map.of("url", fileStorageService.save(file));
    }

    @GetMapping("/categories")
    public List<Category> categories() {
        return petService.categories();
    }

    @GetMapping("/stats")
    public Map<String, Object> stats() {
        return petService.stats();
    }
}
