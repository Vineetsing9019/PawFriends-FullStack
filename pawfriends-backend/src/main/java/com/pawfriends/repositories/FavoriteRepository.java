package com.pawfriends.repositories;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.pawfriends.models.Favorite;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;

public interface FavoriteRepository extends JpaRepository<Favorite, Integer> {

    // My favourites: only pets the public can see (available or adopted). The entity graph reads each pet
    // with its type, owner and adopter in the same query.
    @EntityGraph(attributePaths = { "pet", "pet.category", "pet.postedBy", "pet.adoptedBy" })
    @Query("select f from Favorite f where f.user = :user and f.pet.status in ('AVAILABLE', 'ADOPTED')")
    Page<Favorite> visibleOf(@Param("user") User user, Pageable pageable);

    @Query("select f.pet.id from Favorite f where f.user = :user and f.pet.status in ('AVAILABLE', 'ADOPTED') order by f.id desc")
    List<Integer> visiblePetIdsOf(@Param("user") User user);

    Optional<Favorite> findByUserAndPet(User user, Pet pet);

    List<Favorite> findByPet(Pet pet);

    long countByUser(User user);
}
