package com.pawfriends.config;

import java.util.concurrent.TimeUnit;

import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.caffeine.CaffeineCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.github.benmanes.caffeine.cache.Caffeine;

// Small in-memory cache (Caffeine) for the two lists that change rarely and are read a lot:
// the pet categories and the cities in the filter dropdown. Each entry lives 60 seconds, then it
// is read fresh, so a newly added city shows within a minute without any manual cache clearing.
@Configuration
@EnableCaching
public class CacheConfig {

    @Bean
    public CaffeineCacheManager cacheManager() {
        CaffeineCacheManager manager = new CaffeineCacheManager("categories", "cities");
        manager.setCaffeine(Caffeine.newBuilder()
                .expireAfterWrite(60, TimeUnit.SECONDS)
                .maximumSize(100));
        return manager;
    }
}
