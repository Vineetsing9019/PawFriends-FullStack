package com.pawfriends.repositories;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.pawfriends.models.Pet;
import com.pawfriends.models.Story;
import com.pawfriends.models.User;

public interface StoryRepository extends JpaRepository<Story, Integer> {

    // the entity graph reads the pet (with its type, owner and adopter) and the writer in the same query
    @EntityGraph(attributePaths = { "pet", "pet.category", "pet.postedBy", "pet.adoptedBy", "user" })
    List<Story> findAllByOrderByIdDesc();

    @EntityGraph(attributePaths = { "pet", "pet.category", "pet.postedBy", "pet.adoptedBy", "user" })
    Page<Story> findAllBy(Pageable pageable);

    List<Story> findByPet(Pet pet);

    boolean existsByUserAndPet(User user, Pet pet);

    // Deleting an account: remove this person's stories, and any story on a pet they had listed.
    @Modifying
    @Query("delete from Story s where s.user = :user or s.pet in (select p from Pet p where p.postedBy = :user)")
    int deleteForUserAndTheirPets(@Param("user") User user);
}
