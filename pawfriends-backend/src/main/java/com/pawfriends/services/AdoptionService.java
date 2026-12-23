package com.pawfriends.services;

import static com.pawfriends.repositories.AdoptionRequestRepository.OPEN;
import static com.pawfriends.services.EmailService.esc;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.pawfriends.dto.Forms.AdoptionForm;
import com.pawfriends.models.AdoptionRequest;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;
import com.pawfriends.repositories.AdoptionRequestRepository;
import com.pawfriends.repositories.PetRepository;

// Request a pet, cancel, and the admin's visit / approve / reject.
// Request status: PENDING -> VISIT (meet-and-greet booked, optional) -> APPROVED, or REJECTED / CANCELLED.
@Service
public class AdoptionService {

    private static final DateTimeFormatter VISIT_TIME = DateTimeFormatter.ofPattern("EEE d MMM yyyy, h:mm a", Locale.ENGLISH);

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

    @Transactional
    public AdoptionRequest sendRequest(AdoptionForm form, User user) {
        Pet pet = petService.getPet(form.petId());

        if (PetService.isOwner(pet, user)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This is your own listing");
        }
        if (!PetService.canSee(pet, user)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Pet not found");
        }
        if (!"AVAILABLE".equals(pet.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, pet.getName() + " is not available for adoption");
        }
        if (requestRepository.existsByUserAndPetAndStatus(user, pet, "REJECTED")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The shelter already decided on this request");
        }
        if (requestRepository.existsByUserAndPetAndStatusIn(user, pet, OPEN)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You already requested " + pet.getName() + ". Please wait for the shelter's reply.");
        }
        if (requestRepository.countByUserAndStatusIn(user, OPEN) >= 3) {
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
                "<p>Hi " + esc(user.getName()) + ", thank you for wanting to adopt <b>" + esc(pet.getName()) + "</b>.</p>"
                + "<p>The shelter will look at your request and reply soon. You can follow it on the My Requests page.</p>"
                + "<p><a href='" + emailService.link("/my-requests") + "'>Open My Requests</a></p>");
        notificationService.notify(user, "Your request for " + pet.getName() + " was sent. We will reply soon.", "/my-requests/" + r.getId());
        notificationService.notifyAdmins(user.getName() + " wants to adopt " + pet.getName(), "/admin/requests/" + r.getId());

        // a pet listed by a user: tell the owner too (no contact details until the shelter approves)
        User owner = pet.getPostedBy();
        if (owner != null) {
            notificationService.notify(owner, user.getName() + " from " + user.getCity() + " asked to adopt " + pet.getName()
                    + ". The shelter will check the request.", "/my-pets");
            emailService.sendToUser(owner, "Someone wants to adopt " + pet.getName(), "New adoption request",
                    "<p>Hi " + esc(owner.getName()) + ", <b>" + esc(user.getName()) + "</b> from " + esc(user.getCity())
                    + " asked to adopt <b>" + esc(pet.getName()) + "</b>.</p>"
                    + "<p>The shelter checks every request. We will tell you when " + esc(pet.getName()) + " is adopted.</p>"
                    + "<p><a href='" + emailService.link("/my-pets") + "'>Open My Pets</a></p>");
        }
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

    @Transactional
    public AdoptionRequest cancel(Integer id, User user) {
        AdoptionRequest r = myRequest(id, user);
        if (!OPEN.contains(r.getStatus())) {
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

    // ADMIN books (or moves) a meet-and-greet. The pet stays AVAILABLE.
    @Transactional
    public AdoptionRequest scheduleVisit(Integer id, LocalDateTime visitDate, String visitPlace, String note) {
        AdoptionRequest r = open(id);
        Pet pet = r.getPet();
        if (!"AVAILABLE".equals(pet.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, pet.getName() + " is not available any more");
        }
        boolean moved = "VISIT".equals(r.getStatus());
        r.setStatus("VISIT");
        r.setVisitDate(visitDate);
        r.setVisitPlace(visitPlace.trim());
        if (note != null && !note.isBlank()) {
            r.setAdminNote(note.trim());
        }
        requestRepository.save(r);

        User adopter = r.getUser();
        String when = visitDate.format(VISIT_TIME);
        notificationService.notify(adopter, (moved ? "Your visit to meet " + pet.getName() + " moved to " : "Visit booked: meet " + pet.getName() + " on ")
                + when + " at " + r.getVisitPlace() + ".", "/my-requests/" + r.getId());
        emailService.sendToUser(adopter, (moved ? "New time to meet " : "Come and meet ") + pet.getName(), moved ? "Visit moved" : "Visit booked",
                "<p>Hi " + esc(adopter.getName()) + ", the shelter would like you to meet <b>" + esc(pet.getName()) + "</b>.</p>"
                + "<p><b>When:</b> " + esc(when) + "<br><b>Where:</b> " + esc(r.getVisitPlace()) + "</p>"
                + (note != null && !note.isBlank() ? "<p>Message from the shelter: " + esc(note) + "</p>" : "")
                + "<p>After the visit the shelter will give you its answer.</p>"
                + "<p><a href='" + emailService.link("/my-requests/" + r.getId()) + "'>See your request</a></p>");
        return r;
    }

    @Transactional
    public AdoptionRequest approve(Integer id, String note) {
        AdoptionRequest r = open(id);
        // lock the pet row: two approvals for the same pet at once cannot both pass
        Pet pet = petRepository.lockById(r.getPet().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pet not found"));
        if (!"AVAILABLE".equals(pet.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, pet.getName() + " is not available any more");
        }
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
        for (AdoptionRequest other : requestRepository.findByPetAndStatusIn(pet, OPEN)) {
            if (other.getId().equals(r.getId())) continue;
            other.setStatus("REJECTED");
            other.setAdminNote("Sorry, " + pet.getName() + " was adopted by another family. Please look at our other pets.");
            other.setDecisionDate(LocalDateTime.now());
            requestRepository.save(other);
            notificationService.notify(other.getUser(), pet.getName() + " found another home. Please look at our other pets.", "/pets");
            emailService.sendToUser(other.getUser(), "Update on your request for " + pet.getName(), "Sorry, " + esc(pet.getName()) + " was adopted",
                    "<p>Hi " + esc(other.getUser().getName()) + ", " + esc(pet.getName()) + " was adopted by another family.</p>"
                    + "<p>Many other pets are still waiting. <a href='" + emailService.link("/pets") + "'>See them here</a>.</p>");
        }

        emailService.sendToUser(adopter, "Congratulations! Your request for " + pet.getName() + " is approved", "Approved!",
                "<p>Hi " + esc(adopter.getName()) + ", great news: <b>" + esc(pet.getName()) + "</b> is yours!</p>"
                + (note != null && !note.isBlank() ? "<p>Message from the shelter: " + esc(note) + "</p>" : "")
                + "<p>We will call you on " + esc(r.getPhone()) + " to arrange the pick-up. Adoption is free.</p>"
                + "<p><a href='" + emailService.link("/my-requests/" + r.getId()) + "'>See your request</a></p>");
        notificationService.notify(adopter, "Approved! " + pet.getName() + " is yours. We will call you soon.", "/my-requests/" + r.getId());

        // a pet listed by a user: the owner now gets the adopter's name and phone for the hand-over
        User owner = pet.getPostedBy();
        if (owner != null) {
            notificationService.notify(owner, pet.getName() + " is adopted by " + adopter.getName() + " (phone " + r.getPhone()
                    + "). Please call them to arrange the hand-over.", "/my-pets");
            emailService.sendToUser(owner, pet.getName() + " found a new home", "Your pet is adopted",
                    "<p>Hi " + esc(owner.getName()) + ", the shelter approved <b>" + esc(adopter.getName()) + "</b> from "
                    + esc(adopter.getCity()) + " to adopt <b>" + esc(pet.getName()) + "</b>.</p>"
                    + "<p>Phone: <b>" + esc(r.getPhone()) + "</b>. Please call them to arrange the hand-over.</p>"
                    + "<p>Thank you for finding " + esc(pet.getName()) + " a loving home.</p>");
        }
        return r;
    }

    @Transactional
    public AdoptionRequest reject(Integer id, String note) {
        AdoptionRequest r = open(id);
        r.setStatus("REJECTED");
        r.setAdminNote(note);
        r.setDecisionDate(LocalDateTime.now());
        requestRepository.save(r);

        emailService.sendToUser(r.getUser(), "Update on your request for " + r.getPet().getName(), "Request not approved",
                "<p>Hi " + esc(r.getUser().getName()) + ", sorry, your request for <b>" + esc(r.getPet().getName()) + "</b> was not approved.</p>"
                + (note != null && !note.isBlank() ? "<p>Reason: " + esc(note) + "</p>" : "")
                + "<p>Other pets are waiting for a home. <a href='" + emailService.link("/pets") + "'>See them here</a>.</p>");
        notificationService.notify(r.getUser(), "Your request for " + r.getPet().getName() + " was not approved.", "/my-requests/" + r.getId());
        return r;
    }

    private AdoptionRequest get(Integer id) {
        return requestRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Request not found"));
    }

    // a request the shelter can still act on: PENDING or VISIT
    private AdoptionRequest open(Integer id) {
        AdoptionRequest r = get(id);
        if (!OPEN.contains(r.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This request is already " + r.getStatus().toLowerCase());
        }
        return r;
    }
}
