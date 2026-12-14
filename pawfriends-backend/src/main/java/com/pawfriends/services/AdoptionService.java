package com.pawfriends.services;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.pawfriends.dto.Forms.AdoptionForm;
import com.pawfriends.models.AdoptionRequest;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;
import com.pawfriends.repositories.AdoptionRequestRepository;
import com.pawfriends.repositories.PetRepository;

// Request a pet, cancel, and the admin's approve / reject
@Service
public class AdoptionService {

    @Autowired
    private AdoptionRequestRepository requestRepository;

    @Autowired
    private PetRepository petRepository;

    @Autowired
    private PetService petService;

    @Autowired
    private EmailService emailService;

    @Autowired
    private NotificationService notificationService;

    public AdoptionRequest sendRequest(AdoptionForm form, User user) {
        Pet pet = petService.getPet(form.petId());

        if (!"AVAILABLE".equals(pet.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, pet.getName() + " is not available for adoption");
        }
        if (requestRepository.existsByUserAndPetAndStatus(user, pet, "PENDING")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You already requested " + pet.getName() + ". Please wait for the shelter's reply.");
        }
        if (requestRepository.countByUserAndStatus(user, "PENDING") >= 3) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You can have at most 3 pending requests at a time");
        }

        AdoptionRequest r = new AdoptionRequest();
        r.setPet(pet);
        r.setUser(user);
        r.setMessage(form.message());
        r.setHomeType(form.homeType());
        r.setHasOtherPets(Boolean.TRUE.equals(form.hasOtherPets()));
        r.setExperience(form.experience());
        r.setPhone(form.phone());
        r.setAddress(form.address());
        r = requestRepository.save(r);

        // the pet stays AVAILABLE: other people may still request it (they see "already requested")
        emailService.sendToUser(user, "We got your request for " + pet.getName(), "Request received",
                "<p>Hi " + user.getName() + ", thank you for wanting to adopt <b>" + pet.getName() + "</b>.</p>"
                + "<p>The shelter will look at your request and reply soon. You can follow it on the My Requests page.</p>"
                + "<p><a href='" + emailService.link("/my-requests") + "'>Open My Requests</a></p>");
        notificationService.notify(user, "Your request for " + pet.getName() + " was sent. We will reply soon.", "/my-requests/" + r.getId());
        notificationService.notifyAdmins(user.getName() + " wants to adopt " + pet.getName(), "/admin/requests/" + r.getId());
        return r;
    }

    public List<AdoptionRequest> myRequests(User user) {
        return requestRepository.findByUserOrderByIdDesc(user);
    }

    public AdoptionRequest myRequest(Integer id, User user) {
        AdoptionRequest r = get(id);
        if (!r.getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This is not your request");
        }
        return r;
    }

    public AdoptionRequest cancel(Integer id, User user) {
        AdoptionRequest r = myRequest(id, user);
        if (!"PENDING".equals(r.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only a pending request can be cancelled");
        }
        r.setStatus("CANCELLED");
        r.setDecisionDate(LocalDateTime.now());
        notificationService.notify(user, "You cancelled your request for " + r.getPet().getName() + ".", "/my-requests/" + r.getId());
        return requestRepository.save(r);
    }

    public List<AdoptionRequest> allRequests(String status) {
        return status == null || status.isBlank() ? requestRepository.findAllByOrderByIdDesc()
                : requestRepository.findByStatusOrderByIdDesc(status);
    }

    public AdoptionRequest approve(Integer id, String note) {
        AdoptionRequest r = pending(id);
        Pet pet = r.getPet();
        User adopter = r.getUser();

        r.setStatus("APPROVED");
        r.setAdminNote(note);
        r.setDecisionDate(LocalDateTime.now());
        requestRepository.save(r);

        // the pet is adopted now
        pet.setStatus("ADOPTED");
        pet.setAdoptedBy(adopter);
        pet.setAdoptedByName(adopter.getName());
        pet.setAdoptedByCity(adopter.getCity());
        pet.setAdoptedDate(LocalDate.now());
        petRepository.save(pet);

        // everyone else who asked for this pet gets a polite no
        for (AdoptionRequest other : requestRepository.findByPetAndStatus(pet, "PENDING")) {
            other.setStatus("REJECTED");
            other.setAdminNote("Sorry, " + pet.getName() + " was adopted by another family. Please look at our other pets.");
            other.setDecisionDate(LocalDateTime.now());
            requestRepository.save(other);
            notificationService.notify(other.getUser(), pet.getName() + " found another home. Please look at our other pets.", "/pets");
            emailService.sendToUser(other.getUser(), "Update on your request for " + pet.getName(), "Sorry, " + pet.getName() + " was adopted",
                    "<p>Hi " + other.getUser().getName() + ", " + pet.getName() + " was adopted by another family.</p>"
                    + "<p>Many other pets are still waiting. <a href='" + emailService.link("/pets") + "'>See them here</a>.</p>");
        }

        emailService.sendToUser(adopter, "Congratulations! Your request for " + pet.getName() + " is approved", "Approved!",
                "<p>Hi " + adopter.getName() + ", great news: <b>" + pet.getName() + "</b> is yours!</p>"
                + (note != null && !note.isBlank() ? "<p>Message from the shelter: " + note + "</p>" : "")
                + "<p>We will call you on " + r.getPhone() + " to arrange the pick-up. Adoption is free.</p>"
                + "<p><a href='" + emailService.link("/my-requests/" + r.getId()) + "'>See your request</a></p>");
        notificationService.notify(adopter, "Approved! " + pet.getName() + " is yours. We will call you soon.", "/my-requests/" + r.getId());
        return r;
    }

    public AdoptionRequest reject(Integer id, String note) {
        AdoptionRequest r = pending(id);
        r.setStatus("REJECTED");
        r.setAdminNote(note);
        r.setDecisionDate(LocalDateTime.now());
        requestRepository.save(r);

        emailService.sendToUser(r.getUser(), "Update on your request for " + r.getPet().getName(), "Request not approved",
                "<p>Hi " + r.getUser().getName() + ", sorry, your request for <b>" + r.getPet().getName() + "</b> was not approved.</p>"
                + (note != null && !note.isBlank() ? "<p>Reason: " + note + "</p>" : "")
                + "<p>Other pets are waiting for a home. <a href='" + emailService.link("/pets") + "'>See them here</a>.</p>");
        notificationService.notify(r.getUser(), "Your request for " + r.getPet().getName() + " was not approved.", "/my-requests/" + r.getId());
        return r;
    }

    private AdoptionRequest get(Integer id) {
        return requestRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Request not found"));
    }

    private AdoptionRequest pending(Integer id) {
        AdoptionRequest r = get(id);
        if (!"PENDING".equals(r.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This request is already " + r.getStatus().toLowerCase());
        }
        return r;
    }
}
