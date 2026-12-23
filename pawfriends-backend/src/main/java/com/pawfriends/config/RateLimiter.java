package com.pawfriends.config;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

// Stops brute force (guessing passwords or codes, spamming the contact form).
// Free and in memory: for each key (e.g. "login:1.2.3.4:amit@gmail.com") it remembers the times
// of the last tries and refuses with 429 once there are too many inside the time window.
// The counts reset when the server restarts, which is fine for one small server.
@Component
public class RateLimiter {

    public static final String TOO_MANY = "Too many tries. Please wait a few minutes.";

    private final Map<String, Deque<Long>> hits = new ConcurrentHashMap<>();

    // one try for this key; throws 429 if there were already maxTries inside the last windowSeconds
    public void check(String key, int maxTries, long windowSeconds) {
        long now = System.currentTimeMillis();
        long from = now - windowSeconds * 1000;
        Deque<Long> times = hits.computeIfAbsent(key.toLowerCase(), k -> new ArrayDeque<>());
        synchronized (times) {
            while (!times.isEmpty() && times.peekFirst() < from) {
                times.pollFirst();
            }
            if (times.size() >= maxTries) {
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, TOO_MANY);
            }
            times.addLast(now);
        }
        if (hits.size() > 20_000) {
            cleanUp(now - 3_600_000);
        }
    }

    // "one every windowSeconds": 0 = allowed now (and remembered), otherwise how many seconds are left to wait
    public long waitSeconds(String key, long windowSeconds) {
        long now = System.currentTimeMillis();
        Deque<Long> times = hits.computeIfAbsent(key.toLowerCase(), k -> new ArrayDeque<>());
        synchronized (times) {
            Long last = times.peekLast();
            if (last != null && now - last < windowSeconds * 1000) {
                return Math.max(1, windowSeconds - (now - last) / 1000);
            }
            times.clear();
            times.addLast(now);
            return 0;
        }
    }

    // forget keys with no try in the last hour, so the map does not grow forever
    private void cleanUp(long olderThan) {
        hits.entrySet().removeIf(e -> {
            synchronized (e.getValue()) {
                Long last = e.getValue().peekLast();
                return last == null || last < olderThan;
            }
        });
    }

    // tests start from zero
    public void reset() {
        hits.clear();
    }
}
