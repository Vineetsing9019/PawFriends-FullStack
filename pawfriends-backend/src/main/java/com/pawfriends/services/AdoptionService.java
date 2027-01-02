package com.pawfriends.services;

import static com.pawfriends.repositories.AdoptionRequestRepository.OPEN;
import static com.pawfriends.services.EmailService.esc;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.pawfriends.dto.Forms.AdoptionForm;
import com.pawfriends.dto.PageDto;
import com.pawfriends.models.AdoptionRequest;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;
import com.pawfriends.repositories.AdoptionRequestRepository;
import com.pawfriends.repositories.ListFilters;
import com.pawfriends.repositories.PetRepository;
import com.pawfriends.repositories.UserRepository;

// Request a pet, cancel, and the admin's visit / approve / reject.
// Request status: PENDING -> VISIT (meet-and-greet booked, optional) -> APPROVED, or REJECTED / CANCELLED.
//
// Two people doing things at the same moment (two admins, a double tap, an owner and an admin):
// every method that changes something first LOCKS the rows it is about to change, always in the
// same order: the person (only when sending a request) -> the pet -> the request. The second caller
// waits for the first to finish, then reads the new state and gets a clear "already ..." message.
@Service
public class AdoptionService {

    private static final DateTimeFormatter VISIT_TIME = DateTimeFormatter.ofPattern("EEE d MMM yyyy, h:mm a", Locale.ENGLISH);

    public static final String BLOCKED_NOTE = "This account was blocked";

    @Autowired
    private AdoptionRequestRepository requestRepository;

    @Autowired
    private PetRepository petRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EmailService emailService;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private PublicLists publicLists;

    @Transactional
    public AdoptionRequest sendRequest(AdoptionForm form, User caller) {
        // lock the person: a double tap (or two phones) is handled one request after the other,
        // so "already requested" and "at most 3" below cannot both be passed at once
        User user = userRepository.lockById(caller.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please log in first"));
        // lock the pet: it cannot be adopted or taken down while this request is being saved
        Pet pet = petRepository.lockById(form.petId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pet not found"));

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

        // a pet listed by a user: tell the owner too (first name and city only, no contact details until the shelter approves)
        User owner = pet.getPostedBy();
        if (owner != null) {
            String who = User.firstName(user.getName());
            notificationService.notify(owner, who + " from " + user.getCity() + " asked to adopt " + pet.getName()
                    + ". The shelter will check the request.", "/my-pets");
            emailService.sendToUser(owner, "Someone wants to adopt " + pet.getName(), "New adoption request",
                    "<p>Hi " + esc(owner.getName()) + ", <b>" + esc(who) + "</b> from " + esc(user.getCity())
                    + " asked to adopt <b>" + esc(pet.getName()) + "</b>.</p>"
                    + "<p>The shelter checks every request. We will tell you when " + esc(pet.getName()) + " is adopted.</p>"
                    + "<p><a href='" + emailService.link("/my-pets") + "'>Open My Pets</a></p>");
        }
        return r;
    }

    // My requests, newest first: the plain list, or one page when "page" is sent (status = optional filter)
    public Object myRequests(User user, Integer page, Integer size, String status) {
        return list(ListFilters.requests(user, status, null, false), Sort.by(Sort.Order.desc("requestDate"), Sort.Order.desc("id")), page, size);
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
        AdoptionRequest r = locked(id);
        if (!r.getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This is not your request");
        }
        if (!OPEN.contains(r.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only a pending request can be cancelled");
        }
        Pet pet = r.getPet();
        r.setStatus("CANCELLED");
        r.setDecisionDate(LocalDateTime.now());
        notificationService.notify(user, "You cancelled your request for " + pet.getName() + ".", "/my-requests/" + r.getId());

        // a pet listed by a user: the owner was told about the request, so they are told it is gone too
        User owner = pet.getPostedBy();
        if (owner != null) {
            String who = User.firstName(r.getUser().getName());
            notificationService.notify(owner, who + " cancelled their request for " + pet.getName() + ".", "/my-pets");
            emailService.sendToUser(owner, "A request for " + pet.getName() + " was cancelled", "Request cancelled",
                    "<p>Hi " + esc(owner.getName()) + ", <b>" + esc(who) + "</b> cancelled their request to adopt <b>"
                    + esc(pet.getName()) + "</b>.</p><p>" + esc(pet.getName()) + " stays listed, and other people can still ask.</p>"
                    + "<p><a href='" + emailService.link("/my-pets") + "'>Open My Pets</a></p>");
        }
        return requestRepository.save(r);
    }

    // ADMIN list: the plain list, or one page when "page" is sent.
    // sort = newest | oldest | visit. Not sent: booked visits (status=VISIT) come in visit order, the next
    // visit first; everything else newest first. q = words in the pet's name or the requester's name.
    public Object allRequests(Integer page, Integer size, String sort, String status, String q) {
        boolean visit = "visit".equalsIgnoreCase(sort) || (sort == null || sort.isBlank()) && "VISIT".equalsIgnoreCase(status);
        Sort order = visit ? Sort.unsorted()            // the visit order is set inside ListFilters.requests
                : "oldest".equalsIgnoreCase(sort) ? Sort.by(Sort.Order.asc("id")) : Sort.by(Sort.Order.desc("id"));
        return list(ListFilters.requests(null, status, q, visit), order, page, size);
    }

    private Object list(Specification<AdoptionRequest> filter, Sort sort, Integer page, Integer size) {
        if (page == null) return requestRepository.findAll(filter, sort);
        return PageDto.of(requestRepository.findAll(filter, PageDto.request(page, size, sort)));
    }

    // ADMIN: one request (GET /api/admin/requests/{id})
    public AdoptionRequest adminRequest(Integer id) {
        return get(id);
    }

    // ADMIN: how many requests in each status, for the tab badges. Every status is there, 0 when it has none:
    // {"PENDING":3,"VISIT":1,"APPROVED":5,"REJECTED":2,"CANCELLED":0}. One grouped query.
    public Map<String, Long> requestCounts() {
        Map<String, Long> counts = new LinkedHashMap<>();
        for (String status : List.of("PENDING", "VISIT", "APPROVED", "REJECTED", "CANCELLED")) counts.put(status, 0L);
        for (Object[] row : requestRepository.countPerStatus()) {
            counts.put((String) row[0], (Long) row[1]);
        }
        return counts;
    }

    // booked visits that are still to come (admin dashboard)
    public long upcomingVisits() {
        return requestRepository.countByStatusAndVisitDateAfter("VISIT", LocalDateTime.now());
    }

    // OWNER (or admin): who asked for my pet. First name and city only: no phone, address or message before approval.
    public List<Map<String, Object>> requestsForPet(Integer petId, User viewer) {
        Pet pet = ownedOrAdmin(petId, viewer);
        List<Map<String, Object>> list = new ArrayList<>();
        for (AdoptionRequest r : requestRepository.findByPetOrderByIdDesc(pet)) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", r.getId());
            m.put("userName", User.firstName(r.getUser().getName()));
            m.put("userCity", r.getUser().getCity());
            m.put("status", r.getStatus());
            m.put("requestDate", r.getRequestDate());
            m.put("visitDate", r.getVisitDate());
            m.put("visitPlace", r.getVisitPlace());
            list.add(m);
        }
        return list;
    }

    // OWNER (or admin), after the adoption: who to call for the hand-over. 404 for anyone else and before the adoption.
    public Map<String, Object> adopterOf(Integer petId, User viewer) {
        Pet pet = ownedOrAdmin(petId, viewer);
        if (!"ADOPTED".equals(pet.getStatus()) || pet.getAdoptedBy() == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Not found");
        }
        User adopter = pet.getAdoptedBy();
        // the phone typed in the adoption form (it may be newer than the one in the profile)
        String phone = requestRepository.findFirstByPetAndStatusOrderByIdDesc(pet, "APPROVED")
                .map(AdoptionRequest::getPhone).orElse(adopter.getPhone());
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("name", pet.getAdoptedByFullName() == null ? adopter.getName() : pet.getAdoptedByFullName());
        m.put("phone", phone);
        m.put("city", pet.getAdoptedByCity());
        m.put("adoptedDate", pet.getAdoptedDate());
        return m;
    }

    private Pet ownedOrAdmin(Integer petId, User viewer) {
        Pet pet = petRepository.findById(petId).orElse(null);
        boolean admin = viewer != null && "ROLE_ADMIN".equals(viewer.getRole());
        if (pet == null || !(admin || PetService.isOwner(pet, viewer))) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Not found");      // same answer as "no such pet"
        }
        return pet;
    }

    // ADMIN books (or moves) a meet-and-greet. The pet stays AVAILABLE.
    @Transactional
    public AdoptionRequest scheduleVisit(Integer id, LocalDateTime visitDate, String visitPlace, String note) {
        AdoptionRequest r = open(id);
        Pet pet = r.getPet();
        if (!"AVAILABLE".equals(pet.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, pet.getName() + " is not available any more");
        }
        User adopter = r.getUser();
        refuseBlocked(adopter);
        boolean moved = "VISIT".equals(r.getStatus());
        r.setStatus("VISIT");
        r.setVisitDate(visitDate);
        r.setVisitPlace(visitPlace.trim());
        if (note != null && !note.isBlank()) {
            r.setAdminNote(note.trim());
        }
        requestRepository.save(r);

        String when = visitDate.format(VISIT_TIME);
        notificationService.notify(adopter, (moved ? "Your visit to meet " + pet.getName() + " moved to " : "Visit booked: meet " + pet.getName() + " on ")
                + when + " at " + r.getVisitPlace() + ".", "/my-requests/" + r.getId());
        emailService.sendToUser(adopter, (moved ? "New time to meet " : "Come and meet ") + pet.getName(), moved ? "Visit moved" : "Visit booked",
                "<p>Hi " + esc(adopter.getName()) + ", the shelter would like you to meet <b>" + esc(pet.getName()) + "</b>.</p>"
                + "<p><b>When:</b> " + esc(when) + "<br><b>Where:</b> " + esc(r.getVisitPlace()) + "</p>"
                + (note != null && !note.isBlank() ? "<p>Message from the shelter: " + esc(note) + "</p>" : "")
                + "<p>After the visit the shelter will give you its answer.</p>"
                + "<p><a href='" + emailService.link("/my-requests/" + r.getId()) + "'>See your request</a></p>");

        // a pet listed by a user lives with that family: they must know that someone is coming, when and where
        User owner = pet.getPostedBy();
        if (owner != null) {
            String who = User.firstName(adopter.getName());
            notificationService.notify(owner, (moved ? "Visit moved: " : "Visit booked: ") + who + " from " + adopter.getCity()
                    + " will meet " + pet.getName() + " on " + when + " at " + r.getVisitPlace() + ".", "/my-pets");
            emailService.sendToUser(owner, (moved ? "New visit time for " : "A visit is booked for ") + pet.getName(),
                    moved ? "Visit moved" : "Visit booked",
                    "<p>Hi " + esc(owner.getName()) + ", the shelter booked a visit: <b>" + esc(who) + "</b> from "
                    + esc(adopter.getCity()) + " will meet <b>" + esc(pet.getName()) + "</b>.</p>"
                    + "<p><b>When:</b> " + esc(when) + "<br><b>Where:</b> " + esc(r.getVisitPlace()) + "</p>"
                    + "<p>If the time or place does not suit you, please tell the shelter from the Contact page.</p>"
                    + "<p><a href='" + emailService.link("/my-pets") + "'>Open My Pets</a></p>");
        }
        return r;
    }

    @Transactional
    public AdoptionRequest approve(Integer id, String note) {
        // open() locks the pet row and then the request row: two approvals for the same pet,
        // or an approve and a reject of the same request, cannot both pass
        AdoptionRequest r = open(id);
        Pet pet = r.getPet();
        if (!"AVAILABLE".equals(pet.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, pet.getName() + " is not available any more");
        }
        User adopter = r.getUser();
        refuseBlocked(adopter);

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
        publicLists.changed();      // the home page numbers changed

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

        // the shelter's own pet: the shelter calls. A pet listed by a person: that person calls.
        User owner = pet.getPostedBy();
        String caller = owner == null ? "We" : User.firstName(owner.getName()) + ", the current owner,";

        emailService.sendToUser(adopter, "Congratulations! Your request for " + pet.getName() + " is approved", "Approved!",
                "<p>Hi " + esc(adopter.getName()) + ", great news: <b>" + esc(pet.getName()) + "</b> is yours!</p>"
                + (note != null && !note.isBlank() ? "<p>Message from the shelter: " + esc(note) + "</p>" : "")
                + "<p>" + esc(caller) + " will call you on " + esc(r.getPhone()) + " to arrange the pick-up. Adoption is free.</p>"
                + "<p><a href='" + emailService.link("/my-requests/" + r.getId()) + "'>See your request</a></p>");
        notificationService.notify(adopter, "Approved! " + pet.getName() + " is yours. " + caller + " will call you soon.", "/my-requests/" + r.getId());

        // a pet listed by a user: the owner now gets the adopter's name and phone for the hand-over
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

    // ADMIN blocks or unblocks a person. Blocking also closes their open requests, so no pet can be handed to them.
    @Transactional
    public User toggleActive(Integer userId) {
        User u = userRepository.lockById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        if ("ROLE_ADMIN".equals(u.getRole())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "An admin cannot be blocked");
        }
        u.setActive(!u.isActive());
        u = userRepository.save(u);
        if (u.isActive()) {
            return u;
        }
        for (Object[] ids : requestRepository.openIdsOf(u)) {
            petRepository.lockById((Integer) ids[1]);
            AdoptionRequest r = requestRepository.lockById((Integer) ids[0]).orElse(null);
            if (r == null || !OPEN.contains(r.getStatus())) continue;       // decided a moment ago by someone else
            r.setStatus("REJECTED");
            r.setAdminNote(BLOCKED_NOTE);
            r.setDecisionDate(LocalDateTime.now());
            requestRepository.save(r);
            notificationService.notify(u, "Your request for " + r.getPet().getName() + " was closed.", "/my-requests/" + r.getId());
        }
        return u;
    }

    private static void refuseBlocked(User adopter) {
        if (!adopter.isActive()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    User.firstName(adopter.getName()) + "'s account is blocked. Reject this request, or unblock the account first.");
        }
    }

    private AdoptionRequest get(Integer id) {
        return requestRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Request not found"));
    }

    // Reads a request for changing it: locks its pet first, then the request itself, and only then reads it.
    // (The pet id comes from a small query, so the locked read is the first one and always shows the newest status.)
    private AdoptionRequest locked(Integer id) {
        Integer petId = requestRepository.petIdOf(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Request not found"));
        petRepository.lockById(petId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pet not found"));
        return requestRepository.lockById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Request not found"));
    }

    // a request the shelter can still act on: PENDING or VISIT
    private AdoptionRequest open(Integer id) {
        AdoptionRequest r = locked(id);
        if (!OPEN.contains(r.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This request is already " + r.getStatus().toLowerCase());
        }
        return r;
    }
}
