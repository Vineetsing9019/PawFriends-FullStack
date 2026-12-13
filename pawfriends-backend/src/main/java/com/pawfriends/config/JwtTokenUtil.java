package com.pawfriends.config;

import java.util.Date;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.pawfriends.models.User;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

// Makes and checks the JWT login token (the "entry pass" React sends with every request)
@Component
public class JwtTokenUtil {

    private final SecretKey key;
    private final long validMillis;

    public JwtTokenUtil(@Value("${app.jwt.secret}") String secret, @Value("${app.jwt.valid-hours}") long hours) {
        this.key = Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret));
        this.validMillis = hours * 60 * 60 * 1000;
    }

    public String generateToken(User user) {
        return Jwts.builder()
                .subject(user.getEmail())
                .claim("id", user.getId())
                .claim("name", user.getName())
                .claim("role", user.getRole())
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + validMillis))
                .signWith(key)
                .compact();
    }

    // returns the email inside the token, or null if the token is wrong or expired
    public String getEmail(String token) {
        try {
            Claims claims = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
            return claims.getSubject();
        } catch (JwtException | IllegalArgumentException e) {
            return null;
        }
    }
}
