package com.pawfriends.repositories;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.springframework.data.jpa.domain.Specification;

import com.pawfriends.models.AdoptionRequest;
import com.pawfriends.models.Pet;
import com.pawfriends.models.User;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.From;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;

// The WHERE part of the lists that can be searched and filtered (pets, adoption requests, users).
// The database does the filtering, so a page of 12 is 12 rows read, however long the table is.
public final class ListFilters {

    private ListFilters() {
    }

    // everyday words -> the animal type on the site, the same list as the search box in React (petSearch.js)
    private record Meaning(String type, boolean young, String gender) {
    }

    private static final Map<String, Meaning> WORDS = Map.ofEntries(
            Map.entry("puppy", new Meaning("dog", true, null)), Map.entry("pup", new Meaning("dog", true, null)),
            Map.entry("doggy", new Meaning("dog", false, null)), Map.entry("doggie", new Meaning("dog", false, null)),
            Map.entry("kutta", new Meaning("dog", false, null)), Map.entry("kutra", new Meaning("dog", false, null)),
            Map.entry("\u0915\u0941\u0924\u094d\u0924\u093e", new Meaning("dog", false, null)),
            Map.entry("\u0915\u0941\u0924\u094d\u0930\u093e", new Meaning("dog", false, null)),
            Map.entry("kitten", new Meaning("cat", false, null)), Map.entry("kitty", new Meaning("cat", false, null)),
            Map.entry("billi", new Meaning("cat", false, null)), Map.entry("manjar", new Meaning("cat", false, null)),
            Map.entry("\u092c\u093f\u0932\u094d\u0932\u0940", new Meaning("cat", false, null)),
            Map.entry("\u092e\u093e\u0902\u091c\u0930", new Meaning("cat", false, null)),
            Map.entry("cow", new Meaning("cattle", false, null)), Map.entry("bull", new Meaning("cattle", false, null)),
            Map.entry("calf", new Meaning("cattle", false, null)), Map.entry("ox", new Meaning("cattle", false, null)),
            Map.entry("gai", new Meaning("cattle", false, null)), Map.entry("\u0917\u093e\u092f", new Meaning("cattle", false, null)),
            Map.entry("bunny", new Meaning("rabbit", false, null)),
            Map.entry("parrot", new Meaning("bird", false, null)), Map.entry("popat", new Meaning("bird", false, null)),
            Map.entry("young", new Meaning(null, true, null)), Map.entry("baby", new Meaning(null, true, null)),
            Map.entry("boy", new Meaning(null, false, "male")), Map.entry("girl", new Meaning(null, false, "female")));

    // "  Mumbai  dogs " -> ["mumbai", "dog"] (at most 8 words, so nobody can send a huge query)
    static List<String> words(String q) {
        List<String> words = new ArrayList<>();
        if (q == null) return words;
        for (String w : q.toLowerCase(Locale.ROOT).trim().split("[\\s,]+")) {
            if (w.isEmpty() || words.size() == 8) continue;
            words.add(WORDS.containsKey(w) ? w : single(w));
        }
        return words;
    }

    // "dogs" -> "dog", "puppies" -> "puppy", "bus" stays
    private static String single(String word) {
        if (word.length() > 4 && word.endsWith("ies")) return word.substring(0, word.length() - 3) + "y";
        if (word.length() > 3 && word.endsWith("s") && !word.matches(".*(ss|us|is)$")) return word.substring(0, word.length() - 1);
        return word;
    }

    private static String lower(String s) {
        return s == null ? "" : s.trim().toLowerCase(Locale.ROOT);
    }

    // "contains", with % and _ typed by the visitor taken as plain letters
    private static Predicate has(CriteriaBuilder cb, Expression<String> column, String word) {
        String safe = word.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
        return cb.like(cb.lower(column), "%" + safe + "%", '\\');
    }

    private static Predicate same(CriteriaBuilder cb, Expression<String> column, String value) {
        return cb.equal(cb.lower(column), lower(value));
    }

    // Pets.
    //   statuses  null = any status
    //   postedBy  null = anyone's (set for "My pets")
    //   q         every word must match (AND): name, breed, city, type, age or colour contain it; gender and
    //             size must be the whole word ("male" does not find "Female"); a full type name must be that
    //             type ("cat" does not find "Cattle"); "puppy", "kitten", "boy" ... as in the React search box
    //   types     the type names on the site in small letters, e.g. [dog, cat, bird]
    //   category  type name; city, gender, size: exact, capital letters do not matter
    public static Specification<Pet> pets(Collection<String> statuses, User postedBy, String q, Set<String> types,
            String category, String city, String gender, String size) {
        return (root, query, cb) -> {
            List<Predicate> all = new ArrayList<>();
            if (statuses != null) all.add(root.get("status").in(statuses));
            if (postedBy != null) all.add(cb.equal(root.get("postedBy"), postedBy));
            if (!lower(city).isEmpty()) all.add(same(cb, root.get("city"), city));
            if (!lower(gender).isEmpty()) all.add(same(cb, root.get("gender"), gender));
            if (!lower(size).isEmpty()) all.add(same(cb, root.get("size"), size));
            List<String> words = words(q);
            if (!lower(category).isEmpty() || !words.isEmpty()) {
                Expression<String> type = root.join("category", JoinType.LEFT).get("name");
                if (!lower(category).isEmpty()) all.add(same(cb, type, category));
                for (String w : words) all.add(petWord(cb, root, type, w, types));
            }
            return cb.and(all.toArray(new Predicate[0]));
        };
    }

    private static Predicate petWord(CriteriaBuilder cb, From<?, Pet> pet, Expression<String> type, String w, Set<String> types) {
        Predicate genderOrSize = cb.or(same(cb, pet.get("gender"), w), same(cb, pet.get("size"), w));
        if (types != null && types.contains(w)) {
            return cb.or(genderOrSize, same(cb, type, w));
        }
        List<Predicate> any = new ArrayList<>();
        any.add(genderOrSize);
        for (String column : List.of("name", "breed", "city", "age", "color")) any.add(has(cb, pet.get(column), w));
        any.add(has(cb, type, w));
        Meaning m = WORDS.get(w);
        if (m != null) {
            List<Predicate> means = new ArrayList<>();
            if (m.type() != null) means.add(same(cb, type, m.type()));
            if (m.gender() != null) means.add(same(cb, pet.get("gender"), m.gender()));
            if (m.young()) {
                // under 2 years: "5 months", "1 year", "1 year 6 months"
                Expression<String> age = cb.lower(pet.get("age"));
                means.add(cb.or(cb.and(cb.like(age, "%month%"), cb.notLike(age, "%year%")),
                        cb.like(age, "1 year%"), cb.like(age, "1year%"), cb.like(age, "0 year%")));
            }
            any.add(cb.and(means.toArray(new Predicate[0])));
        }
        return cb.or(any.toArray(new Predicate[0]));
    }

    // Adoption requests.
    //   user        null = everyone's (set for "My requests")
    //   status      null or empty = any
    //   q           every word must be in the pet's name or in the requester's name
    //   visitOrder  true = the next visit first; requests without a visit come last
    public static Specification<AdoptionRequest> requests(User user, String status, String q, boolean visitOrder) {
        return (root, query, cb) -> {
            List<Predicate> all = new ArrayList<>();
            if (user != null) all.add(cb.equal(root.get("user"), user));
            if (status != null && !status.isBlank()) all.add(cb.equal(root.get("status"), status.trim().toUpperCase(Locale.ROOT)));
            List<String> words = words(q);
            if (!words.isEmpty()) {
                Expression<String> petName = root.join("pet", JoinType.LEFT).get("name");
                Expression<String> userName = root.join("user", JoinType.LEFT).get("name");
                // the words as typed: no "dogs" -> "dog" here, these are names
                for (String w : lower(q).split("[\\s,]+")) {
                    if (!w.isEmpty()) all.add(cb.or(has(cb, petName, w), has(cb, userName, w)));
                }
            }
            if (visitOrder && query != null && !Long.class.equals(query.getResultType())) {
                query.orderBy(cb.asc(cb.selectCase().when(cb.isNull(root.get("visitDate")), 1).otherwise(0)),
                        cb.asc(root.get("visitDate")), cb.asc(root.get("id")));
            }
            return cb.and(all.toArray(new Predicate[0]));
        };
    }

    // Users: every word must be in the name, email, city or phone
    public static Specification<User> users(String q) {
        return (root, query, cb) -> {
            List<Predicate> all = new ArrayList<>();
            for (String w : lower(q).split("[\\s,]+")) {
                if (w.isEmpty()) continue;
                all.add(cb.or(has(cb, root.get("name"), w), has(cb, root.get("email"), w),
                        has(cb, root.get("city"), w), has(cb, root.get("phone"), w)));
            }
            return cb.and(all.toArray(new Predicate[0]));
        };
    }
}
