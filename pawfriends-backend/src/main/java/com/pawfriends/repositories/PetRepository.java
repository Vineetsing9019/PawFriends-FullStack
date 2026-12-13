package com.pawfriends.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.pawfriends.models.Category;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;

public interface PetRepository extends JpaRepository<Pet, Integer> {

    List<Pet> findByStatusOrderByIdDesc(String status);

    List<Pet> findByStatusNotInOrderByIdDesc(List<String> statuses);

    List<Pet> findByStatusOrderByAdoptedDateDesc(String status);

    List<Pet> findByPostedByOrderByIdDesc(User user);

    long countByStatus(String status);

    long countByCategory(Category category);
}
