package com.pawfriends.services;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.pawfriends.models.Favorite;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;
import com.pawfriends.repositories.FavoriteRepository;

// The heart button
@Service
public class FavoriteService {

    @Autowired
    private FavoriteRepository favoriteRepository;

    @Autowired
    private PetService petService;

    public List<Favorite> myFavorites(User user) {
        return favoriteRepository.findByUserOrderByIdDesc(user);
    }

    public List<Integer> myFavoritePetIds(User user) {
        return favoriteRepository.findByUserOrderByIdDesc(user).stream().map(f -> f.getPet().getId()).toList();
    }

    // click once = saved, click again = removed
    public Map<String, Object> toggle(Integer petId, User user) {
        Pet pet = petService.getPet(petId);
        Favorite existing = favoriteRepository.findByUserAndPet(user, pet).orElse(null);
        if (existing != null) {
            favoriteRepository.delete(existing);
            return Map.of("saved", false, "message", pet.getName() + " removed from your favourites");
        }
        Favorite f = new Favorite();
        f.setUser(user);
        f.setPet(pet);
        favoriteRepository.save(f);
        return Map.of("saved", true, "message", pet.getName() + " saved to your favourites");
    }
}
