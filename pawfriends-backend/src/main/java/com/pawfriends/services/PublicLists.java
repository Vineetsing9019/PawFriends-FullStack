package com.pawfriends.services;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import com.pawfriends.config.CacheConfig;
import com.pawfriends.models.Category;
import com.pawfriends.repositories.CategoryRepository;
import com.pawfriends.repositories.PetRepository;
import com.pawfriends.repositories.StoryRepository;

// The three public answers every visitor asks for and that rarely change: categories, cities, home page numbers.
// They are kept in memory (config/CacheConfig.java), so most visits do not go to the database for them.
// Rule: whoever saves something that can change them calls changed(); the cache is then empty and the
// next visitor reads fresh values. (They live in their own class because @Cacheable only works when the
// method is called from ANOTHER bean.)
@Service
public class PublicLists {

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private PetRepository petRepository;

    @Autowired
    private StoryRepository storyRepository;

    @Autowired
    private CacheManager cacheManager;

    @Cacheable(CacheConfig.CATEGORIES)
    public List<Category> categories() {
        return List.copyOf(categoryRepository.findAll());
    }

    // cities of the pets people can see, A to Z ("pune" and "Pune " count as one city)
    @Cacheable(CacheConfig.CITIES)
    public List<String> cities() {
        List<String> cities = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (String city : petRepository.visibleCities()) {
            String c = city.trim();
            if (!c.isEmpty() && seen.add(c.toLowerCase(Locale.ROOT))) cities.add(c);
        }
        cities.sort(String.CASE_INSENSITIVE_ORDER);
        return List.copyOf(cities);
    }

    // pets, available, adopted, stories, perCategory (only pets the public can see)
    @Cacheable(CacheConfig.PUBLIC_STATS)
    public Map<String, Object> stats() {
        // grouped queries in place of one count per status and per category
        Map<String, Long> pets = new HashMap<>();
        for (Object[] row : petRepository.countPerStatus()) pets.put((String) row[0], (Long) row[1]);
        Map<String, Object> m = new HashMap<>();
        long available = pets.getOrDefault("AVAILABLE", 0L);
        long adopted = pets.getOrDefault("ADOPTED", 0L);
        m.put("pets", available + adopted);
        m.put("available", available);
        m.put("adopted", adopted);
        m.put("stories", storyRepository.count());
        Map<String, Long> perCategory = new HashMap<>();   // same pets as "pets" above, so the chart adds up to the total
        for (Object[] row : petRepository.countVisiblePerCategory()) perCategory.put((String) row[0], (Long) row[1]);
        m.put("perCategory", Collections.unmodifiableMap(perCategory));
        return Collections.unmodifiableMap(m);
    }

    // Call after saving anything that can change the three answers above: a pet added, edited, approved,
    // rejected, withdrawn, deleted or adopted; a category added or renamed; a story added or deleted.
    // Inside a transaction the cache is emptied only AFTER the commit, so nobody can put the old values back.
    public void changed() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    clear();
                }
            });
        } else {
            clear();
        }
    }

    private void clear() {
        for (String name : cacheManager.getCacheNames()) {
            Cache cache = cacheManager.getCache(name);
            if (cache != null) cache.clear();
        }
    }
}
