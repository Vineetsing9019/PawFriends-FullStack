package com.pawfriends.repositories;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.pawfriends.models.AdoptionRequest;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;

import jakarta.persistence.LockModeType;

public interface AdoptionRequestRepository extends JpaRepository<AdoptionRequest, Integer>, JpaSpecificationExecutor<AdoptionRequest> {

    // a request still waiting for the shelter's answer: PENDING, or VISIT (meet-and-greet booked)
    List<String> OPEN = List.of("PENDING", "VISIT");

    // Every request list goes through these two (filters in ListFilters.requests). The entity graph reads the pet
    // (with its type, owner and adopter) and the requester in the SAME query, not one extra query per row.
    @Override
    @EntityGraph(attributePaths = { "pet", "pet.category", "pet.postedBy", "pet.adoptedBy", "user" })
    Page<AdoptionRequest> findAll(Specification<AdoptionRequest> spec, Pageable pageable);

    @Override
    @EntityGraph(attributePaths = { "pet", "pet.category", "pet.postedBy", "pet.adoptedBy", "user" })
    List<AdoptionRequest> findAll(Specification<AdoptionRequest> spec, Sort sort);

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

    // the same, only for the pets on the page being shown
    @Query("select r.pet.id, count(r) from AdoptionRequest r where r.status in ('PENDING', 'VISIT') and r.pet.id in :petIds group by r.pet.id")
    List<Object[]> countPendingFor(@Param("petIds") Collection<Integer> petIds);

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

    @EntityGraph(attributePaths = { "user" })
    List<AdoptionRequest> findByPetOrderByIdDesc(Pet pet);

    Optional<AdoptionRequest> findFirstByPetAndStatusOrderByIdDesc(Pet pet, String status);

    long countByStatusAndVisitDateAfter(String status, LocalDateTime after);

    // Deleting an account: remove this person's requests, and any request (by anyone) on a pet they listed.
    @Modifying
    @Query("delete from AdoptionRequest r where r.user = :user or r.pet in (select p from Pet p where p.postedBy = :user)")
    int deleteForUserAndTheirPets(@Param("user") User user);
}
