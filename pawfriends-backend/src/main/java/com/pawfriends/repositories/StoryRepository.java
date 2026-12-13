package com.pawfriends.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.pawfriends.models.Pet;
import com.pawfriends.models.Story;
import com.pawfriends.models.User;

public interface StoryRepository extends JpaRepository<Story, Integer> {

    List<Story> findAllByOrderByIdDesc();

    List<Story> findByPet(Pet pet);

    boolean existsByUserAndPet(User user, Pet pet);
}
