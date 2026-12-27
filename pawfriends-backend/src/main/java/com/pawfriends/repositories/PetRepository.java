package com.pawfriends.repositories;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.pawfriends.models.Category;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;

import jakarta.persistence.LockModeType;

public interface PetRepository extends JpaRepository<Pet, Integer> {

    List<Pet> findByStatusOrderByIdDesc(String status);

    List<Pet> findByStatusNotInOrderByIdDesc(Collection<String> statuses);

    // same visible pets, one page at a time (used when ?page= is sent); sort comes from the Pageable
    Page<Pet> findByStatusNotIn(Collection<String> statuses, Pageable pageable);

    // distinct cities of pets the public can see, for the city filter dropdown
    @Query("select distinct p.city from Pet p where p.status in ('AVAILABLE', 'ADOPTED') and p.city is not null and p.city <> '' order by p.city")
    List<String> visibleCities();

    List<Pet> findByStatusOrderByAdoptedDateDesc(String status);

    List<Pet> findByPostedByOrderByIdDesc(User user);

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
}
