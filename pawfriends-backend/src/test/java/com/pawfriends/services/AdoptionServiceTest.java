package com.pawfriends.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.startsWith;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.pawfriends.dto.Forms.AdoptionForm;
import com.pawfriends.models.AdoptionRequest;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;
import com.pawfriends.repositories.AdoptionRequestRepository;
import com.pawfriends.repositories.PetRepository;
import com.pawfriends.repositories.UserRepository;

@ExtendWith(MockitoExtension.class)
class AdoptionServiceTest {

    @Mock private AdoptionRequestRepository requestRepository;
    @Mock private PetRepository petRepository;
    @Mock private UserRepository userRepository;
    @Mock private EmailService emailService;
    @Mock private NotificationService notificationService;
    @Mock private PublicLists publicLists;

    @InjectMocks
    private AdoptionService adoptionService;

    private Pet bella;
    private User amit;
    private User priya;

    @BeforeEach
    void setUp() {
        bella = new Pet();
        bella.setId(1);
        bella.setName("Bella");
        bella.setStatus("AVAILABLE");

        amit = user(2, "Amit", "Pune");
        priya = user(3, "Priya", "Mumbai");

        // the service reads the person and the pet with a row lock before it changes anything
        lenient().when(userRepository.lockById(2)).thenReturn(Optional.of(amit));
        lenient().when(userRepository.lockById(3)).thenReturn(Optional.of(priya));
        lenient().when(petRepository.lockById(1)).thenReturn(Optional.of(bella));
    }

    // a request that is read for changing: the pet row is locked first, then the request row
    private void locked(AdoptionRequest r) {
        lenient().when(requestRepository.petIdOf(r.getId())).thenReturn(Optional.of(r.getPet().getId()));
        lenient().when(requestRepository.lockById(r.getId())).thenReturn(Optional.of(r));
    }

    private static User user(int id, String name, String city) {
        User u = new User();
        u.setId(id);
        u.setName(name);
        u.setEmail(name.toLowerCase() + "@gmail.com");
        u.setCity(city);
        return u;
    }

    private static AdoptionRequest request(int id, Pet pet, User user) {
        AdoptionRequest r = new AdoptionRequest();
        r.setId(id);
        r.setPet(pet);
        r.setUser(user);
        r.setPhone("9876543201");
        return r;
    }

    private static AdoptionForm form(int petId) {
        return new AdoptionForm(petId, "We have a garden and lots of time", "House", false, "First pet", "9876543201",
                "12 MG Road, Pune");
    }

    @Test
    void approvingARequestAdoptsThePetAndRejectsTheOtherPendingRequests() {
        AdoptionRequest amitsRequest = request(10, bella, amit);
        AdoptionRequest priyasRequest = request(11, bella, priya);
        locked(amitsRequest);
        when(requestRepository.findByPetAndStatusIn(bella, AdoptionRequestRepository.OPEN)).thenReturn(List.of(priyasRequest));

        AdoptionRequest result = adoptionService.approve(10, "Pick-up on Sunday");

        assertThat(result.getStatus()).isEqualTo("APPROVED");
        assertThat(result.getAdminNote()).isEqualTo("Pick-up on Sunday");
        assertThat(result.getDecisionDate()).isNotNull();

        assertThat(bella.getStatus()).isEqualTo("ADOPTED");
        assertThat(bella.getAdoptedBy()).isSameAs(amit);
        assertThat(bella.getAdoptedByName()).isEqualTo("Amit");
        assertThat(bella.getAdoptedByCity()).isEqualTo("Pune");
        assertThat(bella.getAdoptedDate()).isEqualTo(LocalDate.now());
        verify(petRepository).save(bella);

        assertThat(priyasRequest.getStatus()).isEqualTo("REJECTED");
        assertThat(priyasRequest.getAdminNote()).contains("adopted by another family");
        verify(notificationService).notify(eq(priya), contains("found another home"), any(String.class));
        verify(notificationService).notify(eq(amit), startsWith("Approved!"), any(String.class));
    }

    @Test
    void rejectingARequestKeepsThePetAvailable() {
        AdoptionRequest r = request(10, bella, amit);
        locked(r);

        AdoptionRequest result = adoptionService.reject(10, "Home is too small for a big dog");

        assertThat(result.getStatus()).isEqualTo("REJECTED");
        assertThat(result.getAdminNote()).isEqualTo("Home is too small for a big dog");
        assertThat(bella.getStatus()).isEqualTo("AVAILABLE");
        verify(requestRepository).save(r);
        verify(petRepository, never()).save(any());
    }

    @Test
    void aDecidedRequestCannotBeDecidedAgain() {
        AdoptionRequest r = request(10, bella, amit);
        r.setStatus("APPROVED");
        locked(r);

        assertThatThrownBy(() -> adoptionService.reject(10, null)).hasMessageContaining("already approved");
        assertThatThrownBy(() -> adoptionService.approve(10, null)).hasMessageContaining("already approved");
        verify(requestRepository, never()).save(any());
    }

    @Test
    void unknownRequestIsNotFound() {
        when(requestRepository.petIdOf(99)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> adoptionService.approve(99, null)).hasMessageContaining("Request not found");
    }

    @Test
    void sendRequestSavesAPendingRequestForAnAvailablePet() {
        when(requestRepository.save(any(AdoptionRequest.class))).thenAnswer(inv -> inv.getArgument(0));

        AdoptionRequest r = adoptionService.sendRequest(form(1), amit);

        assertThat(r.getStatus()).isEqualTo("PENDING");
        assertThat(r.getPet()).isSameAs(bella);
        assertThat(r.getUser()).isSameAs(amit);
        assertThat(bella.getStatus()).isEqualTo("AVAILABLE");
    }

    @Test
    void cannotRequestAPetThatIsNotAvailable() {
        bella.setStatus("ADOPTED");

        assertThatThrownBy(() -> adoptionService.sendRequest(form(1), amit))
                .hasMessageContaining("Bella is not available");
        verify(requestRepository, never()).save(any());
    }

    @Test
    void cannotRequestTheSamePetTwice() {
        when(requestRepository.existsByUserAndPetAndStatusIn(amit, bella, AdoptionRequestRepository.OPEN)).thenReturn(true);

        assertThatThrownBy(() -> adoptionService.sendRequest(form(1), amit))
                .hasMessageContaining("You already requested Bella");
    }

    @Test
    void atMostThreePendingRequests() {
        when(requestRepository.countByUserAndStatusIn(amit, AdoptionRequestRepository.OPEN)).thenReturn(3L);

        assertThatThrownBy(() -> adoptionService.sendRequest(form(1), amit))
                .hasMessageContaining("at most 3 pending requests");
    }

    @Test
    void onlyAPendingRequestCanBeCancelledAndOnlyByItsOwner() {
        AdoptionRequest r = request(10, bella, amit);
        locked(r);
        when(requestRepository.save(r)).thenReturn(r);

        assertThatThrownBy(() -> adoptionService.cancel(10, priya)).hasMessageContaining("not your request");

        assertThat(adoptionService.cancel(10, amit).getStatus()).isEqualTo("CANCELLED");
        assertThatThrownBy(() -> adoptionService.cancel(10, amit)).hasMessageContaining("Only a pending request");
    }

    @Test
    void anOwnerCannotRequestTheirOwnPet() {
        bella.setPostedBy(amit);

        assertThatThrownBy(() -> adoptionService.sendRequest(form(1), amit))
                .hasMessageContaining("This is your own listing");
        verify(requestRepository, never()).save(any());
    }

    @Test
    void aRejectedPersonCannotAskForTheSamePetAgain() {
        when(requestRepository.existsByUserAndPetAndStatus(amit, bella, "REJECTED")).thenReturn(true);

        assertThatThrownBy(() -> adoptionService.sendRequest(form(1), amit))
                .hasMessageContaining("The shelter already decided on this request");
    }

    @Test
    void aHiddenListingCannotBeRequested() {
        bella.setStatus("REVIEW");
        bella.setPostedBy(priya);

        assertThatThrownBy(() -> adoptionService.sendRequest(form(1), amit))
                .hasMessageContaining("Pet not found");
    }

    @Test
    void theOwnerHearsAboutANewRequestAndGetsTheAdoptersPhoneOnApproval() {
        bella.setPostedBy(priya);
        when(requestRepository.save(any(AdoptionRequest.class))).thenAnswer(inv -> {
            AdoptionRequest saved = inv.getArgument(0);
            if (saved.getId() == null) saved.setId(10);
            return saved;
        });

        AdoptionRequest r = adoptionService.sendRequest(form(1), amit);
        verify(notificationService).notify(eq(priya), contains("Amit from Pune asked to adopt Bella"), eq("/my-pets"));

        locked(r);
        adoptionService.approve(10, null);
        verify(notificationService).notify(eq(priya), contains("phone 9876543201"), eq("/my-pets"));
    }

    @Test
    void visitThenApprove() {
        AdoptionRequest r = request(10, bella, amit);
        locked(r);
        LocalDateTime when = LocalDateTime.of(2030, 1, 5, 11, 0);

        adoptionService.scheduleVisit(10, when, "Animal Haven shelter, Thane", "Bring an ID");

        assertThat(r.getStatus()).isEqualTo("VISIT");
        assertThat(r.getVisitDate()).isEqualTo(when);
        assertThat(r.getVisitPlace()).isEqualTo("Animal Haven shelter, Thane");
        assertThat(bella.getStatus()).isEqualTo("AVAILABLE");
        verify(notificationService).notify(eq(amit), startsWith("Visit booked: meet Bella on Sat 5 Jan 2030, 11:00 AM"), any(String.class));

        // moving the visit keeps it a visit
        adoptionService.scheduleVisit(10, when.plusDays(1), "Animal Haven shelter, Thane", null);
        assertThat(r.getVisitDate()).isEqualTo(when.plusDays(1));

        adoptionService.approve(10, null);
        assertThat(r.getStatus()).isEqualTo("APPROVED");
        assertThat(bella.getStatus()).isEqualTo("ADOPTED");
    }

    @Test
    void approveChecksThePetIsStillAvailable() {
        AdoptionRequest r = request(10, bella, amit);
        locked(r);
        bella.setStatus("WITHDRAWN");

        assertThatThrownBy(() -> adoptionService.approve(10, null)).hasMessageContaining("not available any more");
        assertThat(r.getStatus()).isEqualTo("PENDING");
    }

    @Test
    void aVisitRequestCanBeCancelledOrRejected() {
        AdoptionRequest r = request(10, bella, amit);
        r.setStatus("VISIT");
        locked(r);

        assertThat(adoptionService.reject(10, "Sorry").getStatus()).isEqualTo("REJECTED");
    }

    @Test
    void aBlockedPersonCannotBeApprovedOrGivenAVisit() {
        AdoptionRequest r = request(10, bella, amit);
        locked(r);
        amit.setActive(false);

        assertThatThrownBy(() -> adoptionService.approve(10, null)).hasMessageContaining("account is blocked");
        assertThatThrownBy(() -> adoptionService.scheduleVisit(10, LocalDateTime.of(2030, 1, 5, 11, 0), "Shelter", null))
                .hasMessageContaining("account is blocked");
        assertThat(r.getStatus()).isEqualTo("PENDING");
        assertThat(bella.getStatus()).isEqualTo("AVAILABLE");
    }

    @Test
    void theOwnerIsToldAboutAVisitAndAboutACancelledRequestWithFirstNameOnly() {
        bella.setPostedBy(priya);
        amit.setName("Amit Kumar Sharma");
        AdoptionRequest r = request(10, bella, amit);
        locked(r);
        when(requestRepository.save(r)).thenReturn(r);

        adoptionService.scheduleVisit(10, LocalDateTime.of(2030, 1, 5, 11, 0), "Owner's home, Thane", null);
        verify(notificationService).notify(eq(priya),
                eq("Visit booked: Amit from Pune will meet Bella on Sat 5 Jan 2030, 11:00 AM at Owner's home, Thane."), eq("/my-pets"));

        adoptionService.cancel(10, amit);
        verify(notificationService).notify(eq(priya), eq("Amit cancelled their request for Bella."), eq("/my-pets"));
    }

    @Test
    void blockingAPersonRejectsTheirOpenRequests() {
        AdoptionRequest r = request(10, bella, amit);
        locked(r);
        when(userRepository.save(amit)).thenReturn(amit);
        when(requestRepository.openIdsOf(amit)).thenReturn(List.<Object[]>of(new Object[] { 10, 1 }));

        User blocked = adoptionService.toggleActive(2);

        assertThat(blocked.isActive()).isFalse();
        assertThat(r.getStatus()).isEqualTo("REJECTED");
        assertThat(r.getAdminNote()).isEqualTo("This account was blocked");
    }
}
