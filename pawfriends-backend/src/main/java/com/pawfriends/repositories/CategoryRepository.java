package com.pawfriends.repositories;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.pawfriends.models.Category;

public interface CategoryRepository extends JpaRepository<Category, Integer> {

    Optional<Category> findByNameIgnoreCase(String name);
}
