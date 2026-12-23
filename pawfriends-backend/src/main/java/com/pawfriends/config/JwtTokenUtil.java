package com.pawfriends.config;

import java.security.SecureRandom;
import java.util.Date;

import javax.crypto.SecretKey;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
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

    private static final Logger log = LoggerFactory.getLogger(JwtTokenUtil.class);

    private final SecretKey key;
    private final long validMillis;

    // secret = JWT_SECRET (Base64, at least 32 bytes). There is no default in the code on purpose:
    // if it is missing, a random key is made at startup, so logins still work but end on every restart.
    public JwtTokenUtil(@Value("${app.jwt.secret:}") String secret, @Value("${app.jwt.valid-hours}") long hours) {
        if (secret == null || secret.isBlank()) {
            byte[] random = new byte[32];
            new SecureRandom().nextBytes(random);
            this.key = Keys.hmacShaKeyFor(random);
            log.warn("JWT_SECRET is not set: using a random key for this run. Everyone is logged out when the server restarts.");
        } else {
            this.key = Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret.trim()));
        }
        this.validMillis = hours * 60 * 60 * 1000;
    }

    public String generateToken(User user) {
        return Jwts.builder()
                .subject(user.getEmail())
                .claim("id", user.getId())
                .claim("name", user.getName())
                .claim("role", user.getRole())
                .claim("ver", user.getTokenVersion())     // must match the user's tokenVersion
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + validMillis))
                .signWith(key)
                .compact();
    }

    // the checked claims, or null if the token is wrong or expired
    public Claims parse(String token) {
        try {
            return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
        } catch (JwtException | IllegalArgumentException e) {
            return null;
        }
    }

    // returns the email inside the token, or null if the token is wrong or expired
    public String getEmail(String token) {
        Claims claims = parse(token);
        return claims == null ? null : claims.getSubject();
    }

    // the "ver" inside the token (0 for tokens made before versions existed)
    public static int version(Claims claims) {
        Integer v = claims.get("ver", Integer.class);
        return v == null ? 0 : v;
    }
}
