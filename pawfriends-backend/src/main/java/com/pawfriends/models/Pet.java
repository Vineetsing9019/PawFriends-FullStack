package com.pawfriends.models;

import java.time.LocalDate;
import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Transient;

// Table: pet (one row = one animal)
@Entity
// indexes: the columns the lists and counts filter on
@Table(name = "pet", indexes = {
        @Index(name = "idx_pet_status", columnList = "status"),
        @Index(name = "idx_pet_posted_by", columnList = "posted_by"),
        @Index(name = "idx_pet_city", columnList = "city"),
        @Index(name = "idx_pet_created_at", columnList = "createdAt") })
public class Pet {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    private String name;

    private String breed;

    private String age;             // e.g. "2 years", "5 months"

    private String gender;          // Male / Female

    private String size;            // Small / Medium / Large

    private String color;

    private Boolean vaccinated = false;

    private Boolean neutered = false;

    private String city;

    @Column(length = 1000)
    private String description;

    @Column(length = 500)
    private String healthNotes;

    @Column(length = 300)           // the form allows 300 characters
    private String imageUrl;        // "bella.jpg" (sample photo) or "/uploads/xyz.jpg" (uploaded)

    // REVIEW    = a user listed it, waiting for the admin
    // AVAILABLE = can be adopted
    // ADOPTED   = has a new home
    // REJECTED  = listing not accepted by the admin (reason in reviewNote)
    // WITHDRAWN = the owner took the listing down
    private String status = "AVAILABLE";

    @Column(length = 300)
    private String reviewNote;      // the admin's reason when a listing is REJECTED

    @ManyToOne
    @JoinColumn(name = "category_id")
    private Category category;

    @ManyToOne
    @JoinColumn(name = "posted_by")
    @JsonIgnore
    private User postedBy;          // the user who listed it (null = added by the shelter)

    @ManyToOne
    @JoinColumn(name = "adopted_by")
    @JsonIgnore
    private User adoptedBy;

    private String adoptedByName;   // shown on the Adopted Pets page

    private String adoptedByCity;

    private LocalDate adoptedDate;

    private LocalDateTime createdAt = LocalDateTime.now();

    @Transient                      // not a column: filled in by PetService
    private long pendingRequests;   // how many people have already requested this pet

    // extra value sent to React: FIRST name of the user who listed the pet (the full name stays private)
    public String getPostedByName() {
        return postedBy == null ? null : User.firstName(postedBy.getName());
    }

    // same number as pendingRequests (PENDING + VISIT), under the name the My Pets page uses
    public long getOpenRequests() {
        return pendingRequests;
    }

    // id of the user who listed the pet (null = shelter pet). React: "my listing" = pet.postedById === user.id
    public Integer getPostedById() {
        return postedBy == null ? null : postedBy.getId();
    }

    public Pet() {
    }

    // ---- getters and setters ----

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getBreed() {
        return breed;
    }

    public void setBreed(String breed) {
        this.breed = breed;
    }

    public String getAge() {
        return age;
    }

    public void setAge(String age) {
        this.age = age;
    }

    public String getGender() {
        return gender;
    }

    public void setGender(String gender) {
        this.gender = gender;
    }

    public String getSize() {
        return size;
    }

    public void setSize(String size) {
        this.size = size;
    }

    public String getColor() {
        return color;
    }

    public void setColor(String color) {
        this.color = color;
    }

    public Boolean getVaccinated() {
        return vaccinated;
    }

    public void setVaccinated(Boolean vaccinated) {
        this.vaccinated = vaccinated;
    }

    public Boolean getNeutered() {
        return neutered;
    }

    public void setNeutered(Boolean neutered) {
        this.neutered = neutered;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getHealthNotes() {
        return healthNotes;
    }

    public void setHealthNotes(String healthNotes) {
        this.healthNotes = healthNotes;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getReviewNote() {
        return reviewNote;
    }

    public void setReviewNote(String reviewNote) {
        this.reviewNote = reviewNote;
    }

    public Category getCategory() {
        return category;
    }

    public void setCategory(Category category) {
        this.category = category;
    }

    public User getPostedBy() {
        return postedBy;
    }

    public void setPostedBy(User postedBy) {
        this.postedBy = postedBy;
    }

    public User getAdoptedBy() {
        return adoptedBy;
    }

    public void setAdoptedBy(User adoptedBy) {
        this.adoptedBy = adoptedBy;
    }

    // first name only: this is on public pages. The owner gets the full details from GET /api/pets/{id}/adopter
    public String getAdoptedByName() {
        return User.firstName(adoptedByName);
    }

    // the name as saved, for the owner's hand-over details only
    @JsonIgnore
    public String getAdoptedByFullName() {
        return adoptedByName;
    }

    public void setAdoptedByName(String adoptedByName) {
        this.adoptedByName = adoptedByName;
    }

    public String getAdoptedByCity() {
        return adoptedByCity;
    }

    public void setAdoptedByCity(String adoptedByCity) {
        this.adoptedByCity = adoptedByCity;
    }

    public LocalDate getAdoptedDate() {
        return adoptedDate;
    }

    public void setAdoptedDate(LocalDate adoptedDate) {
        this.adoptedDate = adoptedDate;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public long getPendingRequests() {
        return pendingRequests;
    }

    public void setPendingRequests(long pendingRequests) {
        this.pendingRequests = pendingRequests;
    }
}
