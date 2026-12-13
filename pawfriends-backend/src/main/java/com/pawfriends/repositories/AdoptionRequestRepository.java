package com.pawfriends.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.pawfriends.models.AdoptionRequest;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;

public interface AdoptionRequestRepository extends JpaRepository<AdoptionRequest, Integer> {

    List<AdoptionRequest> findByUserOrderByIdDesc(User user);

    List<AdoptionRequest> findAllByOrderByIdDesc();

    List<AdoptionRequest> findByStatusOrderByIdDesc(String status);

    List<AdoptionRequest> findByPetAndStatus(Pet pet, String status);

    List<AdoptionRequest> findByPet(Pet pet);

    boolean existsByUserAndPetAndStatus(User user, Pet pet, String status);

    long countByStatus(String status);

    long countByUserAndStatus(User user, String status);

    // [petId, count] for every pet that has PENDING requests (for the "Requested by 2" tag)
    @Query("select r.pet.id, count(r) from AdoptionRequest r where r.status = 'PENDING' group by r.pet.id")
    List<Object[]> countPendingPerPet();
}
