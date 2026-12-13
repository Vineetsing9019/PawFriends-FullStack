package com.pawfriends.repositories;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.pawfriends.models.Favorite;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;

public interface FavoriteRepository extends JpaRepository<Favorite, Integer> {

    List<Favorite> findByUserOrderByIdDesc(User user);

    Optional<Favorite> findByUserAndPet(User user, Pet pet);

    List<Favorite> findByPet(Pet pet);

    long countByUser(User user);
}
