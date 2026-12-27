package com.pawfriends.config;

import java.util.concurrent.TimeUnit;

import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.caffeine.CaffeineCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.github.benmanes.caffeine.cache.Caffeine;

// Small in-memory cache (Caffeine) for the three public answers that change rarely and are read a lot:
// the pet categories, the cities in the filter dropdown and the home page numbers.
// They are filled and emptied in services/PublicLists.java: every write that can change them empties
// the cache straight away, and each entry also lives at most 60 seconds as a safety net.
// Nothing about one person and nothing for the admin is ever cached.
@Configuration
@EnableCaching
public class CacheConfig {

    public static final String CATEGORIES = "categories";
    public static final String CITIES = "cities";
    public static final String PUBLIC_STATS = "publicStats";

    @Bean
    public CaffeineCacheManager cacheManager() {
        CaffeineCacheManager manager = new CaffeineCacheManager(CATEGORIES, CITIES, PUBLIC_STATS);
        manager.setCaffeine(Caffeine.newBuilder()
                .expireAfterWrite(60, TimeUnit.SECONDS)
                .maximumSize(100));
        return manager;
    }
}
