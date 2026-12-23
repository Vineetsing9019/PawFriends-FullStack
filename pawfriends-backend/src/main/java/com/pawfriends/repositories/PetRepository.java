package com.pawfriends.repositories;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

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
