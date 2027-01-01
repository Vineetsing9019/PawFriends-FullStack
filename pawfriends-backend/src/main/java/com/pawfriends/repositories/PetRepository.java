package com.pawfriends.repositories;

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

import com.pawfriends.models.Category;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;

import jakarta.persistence.LockModeType;

public interface PetRepository extends JpaRepository<Pet, Integer>, JpaSpecificationExecutor<Pet> {

    // Every pet list goes through these two (filters in ListFilters.pets). The entity graph reads the pet's type,
    // owner and adopter in the SAME query (joins), in place of one extra query per pet (the "N+1" problem).
    @Override
    @EntityGraph(attributePaths = { "category", "postedBy", "adoptedBy" })
    Page<Pet> findAll(Specification<Pet> spec, Pageable pageable);

    @Override
    @EntityGraph(attributePaths = { "category", "postedBy", "adoptedBy" })
    List<Pet> findAll(Specification<Pet> spec, Sort sort);

    // cities of the pets people can see (available or adopted), for the city filter
    @Query("select distinct p.city from Pet p where p.status in ('AVAILABLE', 'ADOPTED') and p.city is not null")
    List<String> visibleCities();

    long countByStatus(String status);

    long countByCategory(Category category);

    long countByImageUrl(String imageUrl);

    // [status, count] for the dashboard: one query instead of one per status
    @Query("select p.status, count(p) from Pet p group by p.status")
    List<Object[]> countPerStatus();

    // [category name, count] of the pets people can see (available or adopted)
    @Query("select p.category.name, count(p) from Pet p where p.status in ('AVAILABLE', 'ADOPTED') group by p.category.name")
    List<Object[]> countVisiblePerCategory();

    // reads the pet and locks its row until the transaction ends, so two admins
    // approving two requests for the same pet at the same moment cannot both win
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Pet p where p.id = :id")
    Optional<Pet> lockById(@Param("id") Integer id);

    // Deleting an account: a shelter pet this person adopted keeps its status, but loses the link to them.
    @Modifying
    @Query("update Pet p set p.adoptedBy = null where p.adoptedBy = :user")
    int clearAdoptedBy(@Param("user") User user);

    // Deleting an account: remove the pets this person had listed (their dependent rows are gone first).
    @Modifying
    @Query("delete from Pet p where p.postedBy = :user")
    int deletePostedBy(@Param("user") User user);
}
