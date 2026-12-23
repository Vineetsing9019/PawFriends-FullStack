package com.pawfriends.repositories;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.pawfriends.models.AdoptionRequest;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;

public interface AdoptionRequestRepository extends JpaRepository<AdoptionRequest, Integer> {

    // a request still waiting for the shelter's answer: PENDING, or VISIT (meet-and-greet booked)
    List<String> OPEN = List.of("PENDING", "VISIT");

    List<AdoptionRequest> findByUserOrderByIdDesc(User user);

    List<AdoptionRequest> findAllByOrderByIdDesc();

    List<AdoptionRequest> findByStatusOrderByIdDesc(String status);

    List<AdoptionRequest> findByPetAndStatus(Pet pet, String status);

    List<AdoptionRequest> findByPetAndStatusIn(Pet pet, Collection<String> statuses);

    long countByPetAndStatusIn(Pet pet, Collection<String> statuses);

    List<AdoptionRequest> findByPet(Pet pet);

    boolean existsByUserAndPetAndStatus(User user, Pet pet, String status);

    boolean existsByUserAndPetAndStatusIn(User user, Pet pet, Collection<String> statuses);

    long countByStatus(String status);

    // [status, count] for the dashboard
    @Query("select r.status, count(r) from AdoptionRequest r group by r.status")
    List<Object[]> countPerStatus();

    long countByUserAndStatusIn(User user, Collection<String> statuses);

    // [petId, count] for every pet with open (PENDING or VISIT) requests, for the "Requested by 2" tag
    @Query("select r.pet.id, count(r) from AdoptionRequest r where r.status in ('PENDING', 'VISIT') group by r.pet.id")
    List<Object[]> countPendingPerPet();
}
