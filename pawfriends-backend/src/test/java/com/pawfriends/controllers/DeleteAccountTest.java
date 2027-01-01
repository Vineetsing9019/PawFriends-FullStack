package com.pawfriends.controllers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import com.pawfriends.repositories.AdoptionRequestRepository;

// Deleting an account: the password is checked, the account and everything tied to it is gone,
// and the shared demo accounts are protected.
class DeleteAccountTest extends ApiTestBase {

    @Autowired
    private AdoptionRequestRepository adoptionRequestRepository;

    private static String delForm(String password) {
        return "{\"password\":\"" + password + "\"}";
    }

    @Test
    void deletesTheAccountAndTheirData() throws Exception {
        String email = newEmail("del");
        String token = newUser("Del Tester", email);
        int pet = shelterPet("DeleteMe");
        int reqId = request(token, pet);

        // the request exists and the account exists
        assertThat(adoptionRequestRepository.findById(reqId)).isPresent();
        assertThat(userRepository.findByEmailIgnoreCase(email)).isPresent();

        // wrong password is refused
        call(delete("/api/me"), token, delForm("Wrong@123")).andExpect(status().isBadRequest());
        assertThat(userRepository.findByEmailIgnoreCase(email)).isPresent();

        // the right password deletes the account...
        call(delete("/api/me"), token, delForm(PASSWORD)).andExpect(status().isOk());

        // ...and the account, and the request tied to it, are gone
        assertThat(userRepository.findByEmailIgnoreCase(email)).isEmpty();
        assertThat(adoptionRequestRepository.findById(reqId)).isEmpty();

        // the old login no longer works
        call(post("/api/auth/login"), null, "{\"email\":\"" + email + "\",\"password\":\"" + PASSWORD + "\"}")
                .andExpect(status().isBadRequest());
    }

    @Test
    void cannotDeleteAClosedCodeRaceOrDemoAccount() throws Exception {
        // the shared demo admin cannot be deleted, even with the right password
        String adminToken = admin();
        call(delete("/api/me"), adminToken, delForm("Vineet@123")).andExpect(status().isBadRequest());
        assertThat(userRepository.findByEmailIgnoreCase("vineet@gmail.com")).isPresent();

        // the admin is still usable afterwards
        call(get("/api/admin/users"), adminToken, null).andExpect(status().isOk());
    }
}
