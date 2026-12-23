package com.pawfriends.config;

import java.io.IOException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.pawfriends.models.User;
import com.pawfriends.repositories.UserRepository;
import com.pawfriends.services.MyUserDetailsService;

import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

// Runs before every request: if there is a valid "Bearer <token>", the user is logged in for this request
@Component
public class JwtTokenFilter extends OncePerRequestFilter {

    @Autowired
    private JwtTokenUtil jwtTokenUtil;

    @Autowired
    private UserRepository userRepository;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {

        String header = request.getHeader(HttpHeaders.AUTHORIZATION);

        if (header != null && header.startsWith("Bearer ")) {
            Claims claims = jwtTokenUtil.parse(header.substring(7).trim());
            if (claims != null && claims.getSubject() != null) {
                User user = userRepository.findByEmailIgnoreCase(claims.getSubject()).orElse(null);
                // deleted user, blocked user, or a token from before a password change: not logged in
                if (user != null && user.isActive() && JwtTokenUtil.version(claims) == user.getTokenVersion()) {
                    UserDetails details = MyUserDetailsService.toDetails(user);
                    UsernamePasswordAuthenticationToken auth =
                            new UsernamePasswordAuthenticationToken(details, null, details.getAuthorities());
                    SecurityContextHolder.getContext().setAuthentication(auth);
                }
            }
        }
        chain.doFilter(request, response);
    }
}
