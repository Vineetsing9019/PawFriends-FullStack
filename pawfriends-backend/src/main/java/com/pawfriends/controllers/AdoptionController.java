package com.pawfriends.controllers;

import java.security.Principal;
import java.util.List;
import java.util.Map;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.pawfriends.dto.Forms.AdoptionForm;
import com.pawfriends.dto.Forms.StoryForm;
import com.pawfriends.models.AdoptionRequest;
import com.pawfriends.models.Story;
import com.pawfriends.models.User;
import com.pawfriends.services.AdoptionService;
import com.pawfriends.services.AuthService;
import com.pawfriends.services.FavoriteService;
import com.pawfriends.services.NotificationService;
import com.pawfriends.services.StoryService;

import jakarta.validation.Valid;

// Logged-in user actions: requests, favourites, stories, notifications
@Tag(name = "User", description = "Logged-in user: adoption requests, favourites, stories, notifications")
@RestController
@RequestMapping("/api")
public class AdoptionController {

    @Autowired
    private AdoptionService adoptionService;

    @Autowired
    private FavoriteService favoriteService;

    @Autowired
    private StoryService storyService;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private AuthService authService;

    private User me(Principal p) {
        return authService.findUser(p.getName());
    }

    // ---- adoption requests ----

    @Operation(summary = "Send an adoption request (max 3 pending)")
    @PostMapping("/requests")
    public AdoptionRequest send(@Valid @RequestBody AdoptionForm form, Principal p) {
        return adoptionService.sendRequest(form, me(p));
    }

    @Operation(summary = "My adoption requests (optional page, size, status)")
    @GetMapping("/requests/my")
    public Object my(Principal p, @RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String status) {
        return adoptionService.myRequests(me(p), page, size, status);
    }

    @Operation(summary = "One of my requests")
    @GetMapping("/requests/{id}")
    public AdoptionRequest one(@PathVariable Integer id, Principal p) {
        return adoptionService.myRequest(id, me(p));
    }

    @Operation(summary = "Cancel my pending request")
    @PutMapping("/requests/{id}/cancel")
    public AdoptionRequest cancel(@PathVariable Integer id, Principal p) {
        return adoptionService.cancel(id, me(p));
    }

    // ---- favourites ----

    @Operation(summary = "My favourite pets (optional page, size)")
    @GetMapping("/favorites")
    public Object favorites(Principal p, @RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return favoriteService.myFavorites(me(p), page, size);
    }

    @Operation(summary = "IDs of my favourite pets")
    @GetMapping("/favorites/ids")
    public List<Integer> favoriteIds(Principal p) {
        return favoriteService.myFavoritePetIds(me(p));
    }

    @Operation(summary = "Add or remove a favourite")
    @PostMapping("/favorites/{petId}")
    public Map<String, Object> toggle(@PathVariable Integer petId, Principal p) {
        return favoriteService.toggle(petId, me(p));
    }

    // ---- stories ----

    @Operation(summary = "List happy stories (optional page, size)")
    @GetMapping("/stories")
    public Object stories(@RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return storyService.all(page, size);
    }

    @Operation(summary = "Write a happy story")
    @PostMapping("/stories")
    public Story addStory(@Valid @RequestBody StoryForm form, Principal p) {
        return storyService.add(form, me(p));
    }

    // ---- notifications (bell icon) ----

    @Operation(summary = "My notifications (optional page, size; without page: the newest 100)")
    @GetMapping("/notifications")
    public Object notifications(Principal p, @RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        return notificationService.myNotifications(me(p), page, size);
    }

    @Operation(summary = "Count of unseen notifications")
    @GetMapping("/notifications/count")
    public Map<String, Long> unseen(Principal p) {
        return Map.of("count", notificationService.unseenCount(me(p)));
    }

    @Operation(summary = "Mark all notifications as seen")
    @PutMapping("/notifications/seen")
    public Map<String, String> markSeen(Principal p) {
        notificationService.markAllSeen(me(p));
        return Map.of("message", "ok");
    }

    @Operation(summary = "Clear all my notifications")
    @DeleteMapping("/notifications")
    public Map<String, String> clearNotifications(Principal p) {
        notificationService.clearAll(me(p));
        return Map.of("message", "Notifications cleared");
    }
}
