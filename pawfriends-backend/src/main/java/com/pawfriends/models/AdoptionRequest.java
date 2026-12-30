package com.pawfriends.models;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;

// Table: adoption_request (one row = one person asking for one pet)
@Entity
// indexes: the columns the lists and counts filter on
@Table(name = "adoption_request", indexes = {
        @Index(name = "idx_request_status", columnList = "status"),
        @Index(name = "idx_request_pet_status", columnList = "pet_id, status"),
        @Index(name = "idx_request_user", columnList = "user_id"),
        @Index(name = "idx_request_date", columnList = "requestDate") })
public class AdoptionRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne
    @JoinColumn(name = "pet_id")
    private Pet pet;

    @ManyToOne
    @JoinColumn(name = "user_id")
    private User user;

    @Column(length = 1000)
    private String message;         // why they want to adopt

    private String homeType;        // Flat / House / Farm

    private Boolean hasOtherPets = false;

    private String experience;      // First pet / Had pets before

    private String phone;

    private String address;

    // PENDING, VISIT (meet-and-greet booked), APPROVED, REJECTED, CANCELLED
    private String status = "PENDING";

    @Column(length = 300)           // the forms allow 300 characters
    private String adminNote;

    private LocalDateTime visitDate;    // when status is VISIT: the meet-and-greet

    private String visitPlace;

    private LocalDateTime requestDate = LocalDateTime.now();

    private LocalDateTime decisionDate;

    public AdoptionRequest() {
    }

    // ---- getters and setters ----

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public Pet getPet() {
        return pet;
    }

    public void setPet(Pet pet) {
        this.pet = pet;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getHomeType() {
        return homeType;
    }

    public void setHomeType(String homeType) {
        this.homeType = homeType;
    }

    public Boolean getHasOtherPets() {
        return hasOtherPets;
    }

    public void setHasOtherPets(Boolean hasOtherPets) {
        this.hasOtherPets = hasOtherPets;
    }

    public String getExperience() {
        return experience;
    }

    public void setExperience(String experience) {
        this.experience = experience;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    // PRIVACY: the pet owner's mobile, for the hand-over chat. It is in the answer ONLY when this request is
    // APPROVED and the pet was listed by a person (not the shelter); in every other case the field is left out.
    // A request is sent only to the person who made it (and to the admin), so the two people of an approved
    // request see each other's number and nobody else does: the owner gets the adopter's from
    // GET /api/pets/{id}/adopter (AdoptionService.adopterOf), the adopter gets the owner's here.
    @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL)
    public String getOwnerPhone() {
        if (!"APPROVED".equals(status) || pet == null || pet.getPostedBy() == null) return null;
        return pet.getPostedBy().getPhone();
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getAdminNote() {
        return adminNote;
    }

    public void setAdminNote(String adminNote) {
        this.adminNote = adminNote;
    }

    public LocalDateTime getVisitDate() {
        return visitDate;
    }

    public void setVisitDate(LocalDateTime visitDate) {
        this.visitDate = visitDate;
    }

    public String getVisitPlace() {
        return visitPlace;
    }

    public void setVisitPlace(String visitPlace) {
        this.visitPlace = visitPlace;
    }

    public LocalDateTime getRequestDate() {
        return requestDate;
    }

    public void setRequestDate(LocalDateTime requestDate) {
        this.requestDate = requestDate;
    }

    public LocalDateTime getDecisionDate() {
        return decisionDate;
    }

    public void setDecisionDate(LocalDateTime decisionDate) {
        this.decisionDate = decisionDate;
    }
}
