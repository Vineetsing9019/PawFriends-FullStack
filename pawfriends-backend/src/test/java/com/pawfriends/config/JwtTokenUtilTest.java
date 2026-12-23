package com.pawfriends.config;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

import com.pawfriends.models.User;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

class JwtTokenUtilTest {

    // two different 256-bit test keys (Base64), only used here
    private static final String SECRET = "dGVzdC1zZWNyZXQta2V5LWZvci1qd3QtdW5pdC10ZXN0cy0xMjM0NTY3OA==";
    private static final String OTHER_SECRET = "YW5vdGhlci10ZXN0LWtleS1mb3Itand0LXVuaXQtdGVzdHMtOTg3NjU0MzI=";

    private final JwtTokenUtil jwt = new JwtTokenUtil(SECRET, 24);

    private static User amit() {
        User u = new User();
        u.setId(2);
        u.setName("Amit");
        u.setEmail("amit@gmail.com");
        u.setRole("ROLE_USER");
        return u;
    }

    @Test
    void tokenCarriesTheEmailIdNameAndRole() {
        String token = jwt.generateToken(amit());

        assertThat(jwt.getEmail(token)).isEqualTo("amit@gmail.com");

        var claims = Jwts.parser().verifyWith(Keys.hmacShaKeyFor(Decoders.BASE64.decode(SECRET))).build()
                .parseSignedClaims(token).getPayload();
        assertThat(claims.get("id", Integer.class)).isEqualTo(2);
        assertThat(claims.get("name", String.class)).isEqualTo("Amit");
        assertThat(claims.get("role", String.class)).isEqualTo("ROLE_USER");
        long hours = (claims.getExpiration().getTime() - claims.getIssuedAt().getTime()) / 3_600_000;
        assertThat(hours).isEqualTo(24);
    }

    @Test
    void tokenSignedWithAnotherKeyIsRejected() {
        String forged = new JwtTokenUtil(OTHER_SECRET, 24).generateToken(amit());

        assertThat(jwt.getEmail(forged)).isNull();
    }

    @Test
    void changedTokenIsRejected() {
        String token = jwt.generateToken(amit());
        String[] parts = token.split("\\.");
        String tampered = parts[0] + "." + parts[1] + "x." + parts[2];

        assertThat(jwt.getEmail(tampered)).isNull();
    }

    @Test
    void expiredTokenIsRejected() throws InterruptedException {
        String token = new JwtTokenUtil(SECRET, 0).generateToken(amit());
        Thread.sleep(1100);

        assertThat(jwt.getEmail(token)).isNull();
    }

    @Test
    void rubbishIsRejected() {
        assertThat(jwt.getEmail("not-a-token")).isNull();
        assertThat(jwt.getEmail("")).isNull();
    }

    @Test
    void tokenCarriesTheTokenVersion() {
        User u = amit();
        u.setTokenVersion(3);

        assertThat(JwtTokenUtil.version(jwt.parse(jwt.generateToken(u)))).isEqualTo(3);
    }

    @Test
    void withoutASecretARandomKeyIsUsedAndOtherKeysAreRejected() {
        JwtTokenUtil random = new JwtTokenUtil("", 24);
        String token = random.generateToken(amit());

        assertThat(random.getEmail(token)).isEqualTo("amit@gmail.com");
        assertThat(jwt.getEmail(token)).isNull();
        assertThat(new JwtTokenUtil(null, 24).getEmail(token)).isNull();
    }
}
