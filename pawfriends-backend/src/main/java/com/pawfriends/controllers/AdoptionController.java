package com.pawfriends.controllers;

import java.security.Principal;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.pawfriends.dto.Forms.AdoptionForm;
import com.pawfriends.dto.Forms.StoryForm;
import com.pawfriends.models.AdoptionRequest;
import com.pawfriends.models.Favorite;
import com.pawfriends.models.Notification;
import com.pawfriends.models.Story;
import com.pawfriends.models.User;
import com.pawfriends.services.AdoptionService;
import com.pawfriends.services.AuthService;
import com.pawfriends.services.FavoriteService;
import com.pawfriends.services.NotificationService;
import com.pawfriends.services.StoryService;

import jakarta.validation.Valid;

// Logged-in user actions: requests, favourites, stories, notifications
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

    @PostMapping("/requests")
    public AdoptionRequest send(@Valid @RequestBody AdoptionForm form, Principal p) {
        return adoptionService.sendRequest(form, me(p));
    }

    @GetMapping("/requests/my")
    public List<AdoptionRequest> my(Principal p) {
        return adoptionService.myRequests(me(p));
    }

    @GetMapping("/requests/{id}")
    public AdoptionRequest one(@PathVariable Integer id, Principal p) {
        return adoptionService.myRequest(id, me(p));
    }

    @PutMapping("/requests/{id}/cancel")
    public AdoptionRequest cancel(@PathVariable Integer id, Principal p) {
        return adoptionService.cancel(id, me(p));
    }

    // ---- favourites ----

    @GetMapping("/favorites")
    public List<Favorite> favorites(Principal p) {
        return favoriteService.myFavorites(me(p));
    }

    @GetMapping("/favorites/ids")
    public List<Integer> favoriteIds(Principal p) {
        return favoriteService.myFavoritePetIds(me(p));
    }

    @PostMapping("/favorites/{petId}")
    public Map<String, Object> toggle(@PathVariable Integer petId, Principal p) {
        return favoriteService.toggle(petId, me(p));
    }

    // ---- stories ----

    @GetMapping("/stories")
    public List<Story> stories() {
        return storyService.all();
    }

    @PostMapping("/stories")
    public Story addStory(@Valid @RequestBody StoryForm form, Principal p) {
        return storyService.add(form, me(p));
    }

    // ---- notifications (bell icon) ----

    @GetMapping("/notifications")
    public List<Notification> notifications(Principal p) {
        return notificationService.myNotifications(me(p));
    }

    @GetMapping("/notifications/count")
    public Map<String, Long> unseen(Principal p) {
        return Map.of("count", notificationService.unseenCount(me(p)));
    }

    @PutMapping("/notifications/seen")
    public Map<String, String> markSeen(Principal p) {
        notificationService.markAllSeen(me(p));
        return Map.of("message", "ok");
    }
}
