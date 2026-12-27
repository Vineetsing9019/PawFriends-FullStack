package com.pawfriends.controllers;

import java.security.Principal;
import java.util.List;
import java.util.Map;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.pawfriends.config.RateLimiter;
import com.pawfriends.dto.Forms.PetForm;
import com.pawfriends.models.Category;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;
import com.pawfriends.repositories.UserRepository;
import com.pawfriends.services.AdoptionService;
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

    @Autowired
    private AdoptionService adoptionService;

    @Autowired
    private RateLimiter rateLimiter;

    // Without ?page: the plain array of every visible pet (what the Postman collection and older callers expect).
    // With ?page=0: one page {content, page, size, totalElements, totalPages, last}; size 12 unless sent, 50 at most.
    @Operation(summary = "Pets open for adoption. Optional: page (0 = first), size (12, max 50), sort (newest, oldest, name), "
            + "q (search words), category, city, gender, petSize, status (AVAILABLE, ADOPTED, ALL)")
    @GetMapping("/pets")
    public Object pets(@RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String sort, @RequestParam(required = false) String q,
            @RequestParam(required = false) String category, @RequestParam(required = false) String city,
            @RequestParam(required = false) String gender, @RequestParam(required = false) String petSize,
            @RequestParam(required = false) String status) {
        return petService.publicPets(page, size, sort, q, category, city, gender, petSize, status);
    }

    @Operation(summary = "Cities that have pets (for the filter dropdown)")
    @GetMapping("/pets/cities")
    public List<String> cities() {
        return petService.cities();
    }

    @Operation(summary = "Adopted pets, the newest adoption first (optional page, size)")
    @GetMapping("/pets/adopted")
    public Object adopted(@RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return petService.adoptedPets(page, size);
    }

    // pets the logged-in user listed for rehoming
    @Operation(summary = "Pets I listed for rehoming (optional page, size)")
    @GetMapping("/pets/mine")
    public Object mine(Principal principal, @RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return petService.petsListedBy(authService.findUser(principal.getName()), page, size);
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
    // The server checks the real bytes and saves a clean JPG (max 1600 px, no GPS or other hidden data).
    @Operation(summary = "Upload a pet photo (JPG, PNG or WEBP, max 5 MB, max 20 a day): saved as a clean JPG")
    @PostMapping("/upload")
    public Map<String, String> upload(@RequestParam("file") MultipartFile file, Principal principal) {
        try {
            rateLimiter.check("upload:" + principal.getName(), 20, 24 * 3600);
        } catch (ResponseStatusException e) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "You can upload 20 photos a day. Please try again tomorrow.");
        }
        return Map.of("url", fileStorageService.save(file));
    }

    // ---- the owner's view of their own listing ----

    @Operation(summary = "Who asked for my pet (owner or admin): first name, city, status and visit only")
    @GetMapping("/pets/{id}/requests")
    public List<Map<String, Object>> requestsForMyPet(@PathVariable Integer id, Principal principal) {
        return adoptionService.requestsForPet(id, authService.findUser(principal.getName()));
    }

    @Operation(summary = "Hand-over details after adoption (owner or admin): the adopter's name, phone, city and the date")
    @GetMapping("/pets/{id}/adopter")
    public Map<String, Object> adopter(@PathVariable Integer id, Principal principal) {
        return adoptionService.adopterOf(id, authService.findUser(principal.getName()));
    }

    @Operation(summary = "Pet categories")
    @GetMapping("/categories")
    public List<Category> categories() {
        return petService.categories();
    }

    // review / request counts are added only when the caller is the admin
    @Operation(summary = "Counts for the home page (the admin also gets review and request counts)")
    @GetMapping("/stats")
    public Map<String, Object> stats(Authentication auth) {
        boolean admin = auth != null && auth.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        return petService.stats(admin);
    }
}
