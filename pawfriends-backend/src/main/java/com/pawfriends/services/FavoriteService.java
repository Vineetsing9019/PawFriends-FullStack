package com.pawfriends.services;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.pawfriends.dto.PageDto;
import com.pawfriends.models.Favorite;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;
import com.pawfriends.repositories.FavoriteRepository;

// The heart button
@Service
public class FavoriteService {

    // only pets the public can see can be saved (and are listed)
    private static final List<String> SAVABLE = List.of("AVAILABLE", "ADOPTED");

    @Autowired
    private FavoriteRepository favoriteRepository;

    @Autowired
    private PetService petService;

    // newest first: the plain list, or one page when "page" is sent
    public Object myFavorites(User user, Integer page, Integer size) {
        Sort newest = Sort.by(Sort.Order.desc("id"));
        if (page == null) return favoriteRepository.visibleOf(user, Pageable.unpaged(newest)).getContent();
        return PageDto.of(favoriteRepository.visibleOf(user, PageDto.request(page, size, newest)));
    }

    public List<Integer> myFavoritePetIds(User user) {
        return favoriteRepository.visiblePetIdsOf(user);
    }

    // click once = saved, click again = removed.
    // No @Transactional on purpose: a double-click makes two inserts at once; the second one hits the
    // unique (user, pet) key and is answered as "saved" instead of an error.
    public Map<String, Object> toggle(Integer petId, User user) {
        Pet pet = petService.getPet(petId);
        Favorite existing = favoriteRepository.findByUserAndPet(user, pet).orElse(null);
        if (existing != null) {
            favoriteRepository.delete(existing);      // removing always works, even for a hidden pet
            return Map.of("saved", false, "message", pet.getName() + " removed from your favourites");
        }
        if (!SAVABLE.contains(pet.getStatus())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Pet not found");
        }
        Favorite f = new Favorite();
        f.setUser(user);
        f.setPet(pet);
        try {
            favoriteRepository.saveAndFlush(f);
        } catch (DataIntegrityViolationException e) {
            // the other click already saved it
        }
        return Map.of("saved", true, "message", pet.getName() + " saved to your favourites");
    }
}
