package com.pawfriends.services;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import com.pawfriends.models.User;
import com.pawfriends.repositories.UserRepository;

// Spring Security asks this class: "who is this email?"
@Service
public class MyUserDetailsService implements UserDetailsService {

    @Autowired
    private UserRepository userRepository;

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new UsernameNotFoundException("No account with " + email));
        return toDetails(user);
    }

    public static UserDetails toDetails(User user) {
        return org.springframework.security.core.userdetails.User
                .withUsername(user.getEmail())
                .password(user.getPassword() == null ? "" : user.getPassword())
                .authorities(user.getRole())        // ROLE_USER or ROLE_ADMIN
                .disabled(!user.isActive())         // blocked users cannot use the app
                .build();
    }
}
