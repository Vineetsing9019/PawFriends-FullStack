package com.pawfriends.repositories;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.pawfriends.models.AdoptionRequest;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;

import jakarta.persistence.LockModeType;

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

    // ---- locks (round 2): every change to a request happens with its pet row locked first, then the request row ----

    // which pet a request is for, without loading the request (so the locked read below is the first, fresh one)
    @Query("select r.pet.id from AdoptionRequest r where r.id = :id")
    Optional<Integer> petIdOf(@Param("id") Integer id);

    // reads the request and locks its row until the transaction ends: approve, reject, visit and
    // cancel on the same request run one after the other, and the later ones see the new status
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from AdoptionRequest r where r.id = :id")
    Optional<AdoptionRequest> lockById(@Param("id") Integer id);

    // [requestId, petId] of a person's open requests, in pet order (so several pets are always locked in the same order)
    @Query("select r.id, r.pet.id from AdoptionRequest r where r.user = :user and r.status in ('PENDING', 'VISIT') order by r.pet.id, r.id")
    List<Object[]> openIdsOf(@Param("user") User user);

    List<AdoptionRequest> findByPetOrderByIdDesc(Pet pet);

    Optional<AdoptionRequest> findFirstByPetAndStatusOrderByIdDesc(Pet pet, String status);

    // booked visits, the next one first
    List<AdoptionRequest> findByStatusOrderByVisitDateAscIdAsc(String status);

    long countByStatusAndVisitDateAfter(String status, LocalDateTime after);
}
