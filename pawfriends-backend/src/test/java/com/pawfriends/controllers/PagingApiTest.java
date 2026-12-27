package com.pawfriends.controllers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.ResultActions;

import com.jayway.jsonpath.JsonPath;

import jakarta.persistence.EntityManagerFactory;

// Round 3: every list answers with the plain array when no "page" is sent, and with one page
// {content, page, size, totalElements, totalPages, last} when it is. Plus the filters, the sort names,
// the two new endpoints, the cache being emptied on a write, and "a list is a fixed number of queries".
// No test here knows how many sample pets there are: each one makes its own rows with a one-off word.
class PagingApiTest extends ApiTestBase {

    @Autowired private EntityManagerFactory entityManagerFactory;

    // one admin login per test (logins are rate limited)
    private String adminToken;

    @Override
    protected String admin() throws Exception {
        if (adminToken == null) adminToken = super.admin();
        return adminToken;
    }

    // a word no other pet, city or person has: letters only (the forms allow no digits in a name or city)
    private static String word(String start) {
        StringBuilder letters = new StringBuilder(start);
        for (long n = System.nanoTime(); n > 0; n /= 26) letters.append((char) ('a' + n % 26));
        return letters.append('x').toString();
    }

    private static String pet(String name, String city, String gender, String size) {
        return "{\"name\":\"" + name + "\",\"breed\":\"Indie\",\"age\":\"2 years\",\"gender\":\"" + gender + "\",\"size\":\"" + size + "\","
                + "\"color\":\"Brown\",\"city\":\"" + city + "\",\"description\":\"A calm test pet who loves walks\",\"categoryId\":1}";
    }

    private int addPet(String name, String city, String gender, String size) throws Exception {
        return JsonPath.read(body(call(post("/api/admin/pets"), admin(), pet(name, city, gender, size)).andExpect(status().isOk())), "$.id");
    }

    private ResultActions page(String url, String token) throws Exception {
        return call(get(url), token, null).andExpect(status().isOk());
    }

    private static void isPage(ResultActions r, int page, int size) throws Exception {
        r.andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.page").value(page))
                .andExpect(jsonPath("$.size").value(size))
                .andExpect(jsonPath("$.totalElements").isNumber())
                .andExpect(jsonPath("$.totalPages").isNumber())
                .andExpect(jsonPath("$.last").isBoolean());
    }

    // ---------- GET /api/pets ----------

    @Test
    void petsWithoutPageIsStillThePlainArrayOfVisiblePets() throws Exception {
        String body = body(page("/api/pets", null).andExpect(jsonPath("$").isArray()));
        List<String> statuses = JsonPath.read(body, "$[*].status");
        assertThat(statuses).isNotEmpty().containsOnly("AVAILABLE", "ADOPTED");
        // newest first, as before
        List<Integer> ids = JsonPath.read(body, "$[*].id");
        assertThat(ids).isSortedAccordingTo((a, b) -> b - a);
    }

    @Test
    void petsWithPageIsOnePageOfAvailablePets() throws Exception {
        ResultActions r = page("/api/pets?page=0", null);
        isPage(r, 0, 12);
        String body = body(r);
        List<String> statuses = JsonPath.read(body, "$.content[*].status");
        assertThat(statuses).isNotEmpty().hasSizeLessThanOrEqualTo(12).containsOnly("AVAILABLE");
        // the fields of a pet are the same as in the plain array
        r.andExpect(jsonPath("$.content[0].category.name").isString())
                .andExpect(jsonPath("$.content[0].pendingRequests").isNumber())
                .andExpect(jsonPath("$.content[0].postedBy").doesNotExist())
                .andExpect(jsonPath("$.content[0].adoptedBy").doesNotExist());
    }

    @Test
    void sizeIsCappedAtFiftyAndPagesAddUp() throws Exception {
        isPage(page("/api/pets?page=0&size=500", null), 0, 50);
        isPage(page("/api/pets?page=0&size=0", null), 0, 12);
        isPage(page("/api/pets?page=-3&size=5", null), 0, 5);

        String city = word("Pagecity");
        for (int i = 0; i < 3; i++) addPet(word("Pager"), city, "Male", "Medium");
        page("/api/pets?page=0&size=2&city=" + city, null)
                .andExpect(jsonPath("$.content.length()").value(2)).andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.totalPages").value(2)).andExpect(jsonPath("$.last").value(false));
        page("/api/pets?page=1&size=2&city=" + city, null)
                .andExpect(jsonPath("$.content.length()").value(1)).andExpect(jsonPath("$.page").value(1))
                .andExpect(jsonPath("$.last").value(true));
        // a page after the last one is empty, not an error
        page("/api/pets?page=9&size=2&city=" + city, null).andExpect(jsonPath("$.content.length()").value(0));
    }

    @Test
    void petFiltersWorkAlone() throws Exception {
        String city = word("Filtercity");
        String boy = word("Filterboy");
        String girl = word("Filtergirl");
        addPet(boy, city, "Male", "Large");
        addPet(girl, city, "Female", "Small");
        String base = "/api/pets?page=0&city=" + city;

        page(base, null).andExpect(jsonPath("$.totalElements").value(2));
        page("/api/pets?page=0&city=" + city.toUpperCase(), null).andExpect(jsonPath("$.totalElements").value(2));      // capital letters do not matter
        page(base + "&gender=Female", null).andExpect(jsonPath("$.totalElements").value(1)).andExpect(jsonPath("$.content[0].name").value(girl));
        page(base + "&gender=male", null).andExpect(jsonPath("$.totalElements").value(1)).andExpect(jsonPath("$.content[0].name").value(boy));
        page(base + "&petSize=Large", null).andExpect(jsonPath("$.totalElements").value(1)).andExpect(jsonPath("$.content[0].name").value(boy));
        page(base + "&category=Dog", null).andExpect(jsonPath("$.totalElements").value(2));
        page(base + "&category=Cat", null).andExpect(jsonPath("$.totalElements").value(0));
        page(base + "&status=ADOPTED", null).andExpect(jsonPath("$.totalElements").value(0));
        page(base + "&status=ALL", null).andExpect(jsonPath("$.totalElements").value(2));
        // the plain array takes the same filters
        page("/api/pets?city=" + city + "&gender=Female", null).andExpect(jsonPath("$.length()").value(1)).andExpect(jsonPath("$[0].name").value(girl));
    }

    @Test
    void searchNeedsEveryWord() throws Exception {
        String city = word("Searchcity");
        String boy = word("Searchboy");
        String girl = word("Searchgirl");
        addPet(boy, city, "Male", "Large");
        addPet(girl, city, "Female", "Small");

        page("/api/pets?page=0&q=" + boy, null).andExpect(jsonPath("$.totalElements").value(1));
        page("/api/pets?page=0&q=" + boy.toUpperCase() + " " + city, null).andExpect(jsonPath("$.totalElements").value(1));
        page("/api/pets?page=0&q=" + boy + " " + word("nothing"), null).andExpect(jsonPath("$.totalElements").value(0));
        page("/api/pets?page=0&q=" + city + " indie brown", null).andExpect(jsonPath("$.totalElements").value(2));      // breed and colour
        page("/api/pets?page=0&q=" + city + " dogs", null).andExpect(jsonPath("$.totalElements").value(2));             // type, plural
        page("/api/pets?page=0&q=" + city + " cat", null).andExpect(jsonPath("$.totalElements").value(0));
        // "male" is the whole word: it does not find the Female pet
        page("/api/pets?page=0&q=" + city + " male", null).andExpect(jsonPath("$.totalElements").value(1)).andExpect(jsonPath("$.content[0].name").value(boy));
        page("/api/pets?page=0&q=" + city + " girl", null).andExpect(jsonPath("$.totalElements").value(1)).andExpect(jsonPath("$.content[0].name").value(girl));
        page("/api/pets?page=0&q=" + city + " small", null).andExpect(jsonPath("$.totalElements").value(1)).andExpect(jsonPath("$.content[0].name").value(girl));
        // % and _ are plain letters, not "anything"
        page("/api/pets?page=0&city=" + city + "&q=%25", null).andExpect(jsonPath("$.totalElements").value(0));
        page("/api/pets?page=0&city=" + city + "&q=_", null).andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    void petSortNames() throws Exception {
        String city = word("Sortcity");
        int b = addPet("Bbb" + word(""), city, "Male", "Medium");
        int a = addPet("aaa" + word(""), city, "Male", "Medium");
        String base = "/api/pets?page=0&city=" + city;
        page(base, null).andExpect(jsonPath("$.content[0].id").value(a)).andExpect(jsonPath("$.content[1].id").value(b));              // newest first
        page(base + "&sort=newest", null).andExpect(jsonPath("$.content[0].id").value(a));
        page(base + "&sort=oldest", null).andExpect(jsonPath("$.content[0].id").value(b)).andExpect(jsonPath("$.content[1].id").value(a));
        page(base + "&sort=name", null).andExpect(jsonPath("$.content[0].id").value(a)).andExpect(jsonPath("$.content[1].id").value(b));  // a before B
        page(base + "&sort=whatever", null).andExpect(jsonPath("$.content[0].id").value(a));                                           // unknown = default
    }

    // ---------- GET /api/pets/cities and the cache ----------

    @Test
    void citiesArePublicSortedAndFreshAfterAWrite() throws Exception {
        page("/api/pets/cities", null).andExpect(jsonPath("$").isArray());      // also fills the cache
        String city = word("Zzcity");
        int id = addPet(word("Citypet"), city, "Male", "Medium");
        List<String> cities = JsonPath.read(body(page("/api/pets/cities", null)), "$");
        assertThat(cities).contains(city).doesNotHaveDuplicates().isSortedAccordingTo(String.CASE_INSENSITIVE_ORDER);
        // the pet goes away: so does its city, straight away
        call(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/admin/pets/" + id), admin(), null).andExpect(status().isOk());
        cities = JsonPath.read(body(page("/api/pets/cities", null)), "$");
        assertThat(cities).doesNotContain(city);
    }

    @Test
    void categoriesAndHomeNumbersAreFreshAfterAWrite() throws Exception {
        int before = JsonPath.read(body(page("/api/stats", null)), "$.pets");
        page("/api/categories", null).andExpect(jsonPath("$").isArray());
        addPet(word("Statpet"), "Pune", "Male", "Medium");
        int after = JsonPath.read(body(page("/api/stats", null)), "$.pets");
        assertThat(after).isEqualTo(before + 1);

        String name = word("Type");
        call(post("/api/admin/categories"), admin(), "{\"name\":\"" + name + "\",\"icon\":\"x\",\"description\":\"test\"}").andExpect(status().isOk());
        List<String> names = JsonPath.read(body(page("/api/categories", null)), "$[*].name");
        assertThat(names).contains(name);
        // a visitor never gets the admin's numbers, whoever filled the cache
        page("/api/stats", admin()).andExpect(jsonPath("$.pendingRequests").isNumber());
        page("/api/stats", null).andExpect(jsonPath("$.pendingRequests").doesNotExist()).andExpect(jsonPath("$.review").doesNotExist());
    }

    // ---------- the other public lists ----------

    @Test
    void adoptedAndStoriesPages() throws Exception {
        page("/api/pets/adopted", null).andExpect(jsonPath("$").isArray());
        ResultActions r = page("/api/pets/adopted?page=0&size=2", null);
        isPage(r, 0, 2);
        List<String> statuses = JsonPath.read(body(r), "$.content[*].status");
        assertThat(statuses).isNotEmpty().hasSizeLessThanOrEqualTo(2).containsOnly("ADOPTED");
        List<String> dates = JsonPath.read(body(r), "$.content[*].adoptedDate");
        assertThat(dates).isSortedAccordingTo((x, y) -> y.compareTo(x));     // newest adoption first

        page("/api/stories", null).andExpect(jsonPath("$").isArray()).andExpect(jsonPath("$[0].userName").isString());
        r = page("/api/stories?page=0&size=1", null);
        isPage(r, 0, 1);
        r.andExpect(jsonPath("$.content.length()").value(1)).andExpect(jsonPath("$.content[0].pet.name").isString())
                .andExpect(jsonPath("$.content[0].userName").isString()).andExpect(jsonPath("$.content[0].user").doesNotExist());
        isPage(page("/api/stories?page=0&size=999", null), 0, 50);
    }

    // ---------- the logged-in user's lists ----------

    @Test
    void myListsPages() throws Exception {
        String email = newEmail("pager");
        String token = newUser("Pager Person", email);
        int petA = shelterPet(word("Mine"));
        int petB = shelterPet(word("Mine"));

        // favourites
        call(post("/api/favorites/" + petA), token, null).andExpect(status().isOk());
        call(post("/api/favorites/" + petB), token, null).andExpect(status().isOk());
        page("/api/favorites", token).andExpect(jsonPath("$.length()").value(2)).andExpect(jsonPath("$[0].pet.id").value(petB));
        ResultActions r = page("/api/favorites?page=0&size=1", token);
        isPage(r, 0, 1);
        r.andExpect(jsonPath("$.totalElements").value(2)).andExpect(jsonPath("$.content[0].pet.id").value(petB))
                .andExpect(jsonPath("$.content[0].pet.category.name").isString()).andExpect(jsonPath("$.content[0].user").doesNotExist());
        page("/api/favorites/ids", token).andExpect(jsonPath("$.length()").value(2));

        // my requests
        int requestId = request(token, petA);
        page("/api/requests/my", token).andExpect(jsonPath("$.length()").value(1)).andExpect(jsonPath("$[0].id").value(requestId));
        r = page("/api/requests/my?page=0", token);
        isPage(r, 0, 12);
        r.andExpect(jsonPath("$.totalElements").value(1)).andExpect(jsonPath("$.content[0].pet.id").value(petA))
                .andExpect(jsonPath("$.content[0].user.email").value(email));
        page("/api/requests/my?page=0&status=PENDING", token).andExpect(jsonPath("$.totalElements").value(1));
        page("/api/requests/my?page=0&status=approved", token).andExpect(jsonPath("$.totalElements").value(0));

        // notifications (the request made one)
        page("/api/notifications", token).andExpect(jsonPath("$").isArray()).andExpect(jsonPath("$[0].message").isString());
        r = page("/api/notifications?page=0&size=1", token);
        isPage(r, 0, 1);
        r.andExpect(jsonPath("$.content.length()").value(1)).andExpect(jsonPath("$.content[0].user").doesNotExist());

        // my listed pets
        String listed = word("Listed");
        call(post("/api/pets"), token, petForm(listed, "")).andExpect(status().isOk());
        page("/api/pets/mine", token).andExpect(jsonPath("$.length()").value(1)).andExpect(jsonPath("$[0].name").value(listed));
        r = page("/api/pets/mine?page=0&size=5", token);
        isPage(r, 0, 5);
        r.andExpect(jsonPath("$.totalElements").value(1)).andExpect(jsonPath("$.content[0].status").value("REVIEW"))
                .andExpect(jsonPath("$.content[0].postedByName").value("Pager"));

        // not logged in: still 401, with or without page
        call(get("/api/favorites?page=0"), null, null).andExpect(status().isUnauthorized());
        call(get("/api/pets/mine?page=0"), null, null).andExpect(status().isUnauthorized());
    }

    // ---------- admin lists ----------

    @Test
    void adminPetsPage() throws Exception {
        String token = newUser("Lister Person", newEmail("lister"));
        String name = word("Adminpet");
        call(post("/api/pets"), token, petForm(name, "")).andExpect(status().isOk());       // waits for review

        page("/api/admin/pets", admin()).andExpect(jsonPath("$").isArray());
        ResultActions r = page("/api/admin/pets?page=0&q=" + name, admin());
        isPage(r, 0, 12);
        r.andExpect(jsonPath("$.totalElements").value(1)).andExpect(jsonPath("$.content[0].status").value("REVIEW"));
        page("/api/admin/pets?page=0&status=REVIEW&q=" + name, admin()).andExpect(jsonPath("$.totalElements").value(1));
        page("/api/admin/pets?page=0&status=AVAILABLE&q=" + name, admin()).andExpect(jsonPath("$.totalElements").value(0));
        List<String> statuses = JsonPath.read(body(page("/api/admin/pets?page=0&size=50&status=REVIEW", admin())), "$.content[*].status");
        assertThat(statuses).isNotEmpty().containsOnly("REVIEW");
        List<Integer> ids = JsonPath.read(body(page("/api/admin/pets?page=0&size=50&sort=oldest", admin())), "$.content[*].id");
        assertThat(ids).isSorted();
        isPage(page("/api/admin/pets?page=0&size=51", admin()), 0, 50);
        // the public list never shows it, whatever is asked
        page("/api/pets?page=0&status=ALL&q=" + name, null).andExpect(jsonPath("$.totalElements").value(0));
        page("/api/pets?page=0&status=REVIEW&q=" + name, null).andExpect(jsonPath("$.totalElements").value(0));
        // admin only
        call(get("/api/admin/pets?page=0"), token, null).andExpect(status().isForbidden());
    }

    @Test
    void adminRequestsPageCountsAndSort() throws Exception {
        String person = word("Asker");
        String token = newUser(person + " Person", newEmail("asker"));
        String petName = word("Wanted");
        int petId = shelterPet(petName);
        int other = shelterPet(word("Other"));

        int pendingBefore = JsonPath.read(body(page("/api/admin/requests/counts", admin())), "$.PENDING");
        int first = request(token, petId);
        int second = request(token, other);

        // counts: every status is there, 0 included
        ResultActions counts = page("/api/admin/requests/counts", admin());
        for (String s : List.of("PENDING", "VISIT", "APPROVED", "REJECTED", "CANCELLED")) counts.andExpect(jsonPath("$." + s).isNumber());
        counts.andExpect(jsonPath("$.PENDING").value(pendingBefore + 2));
        call(get("/api/admin/requests/counts"), token, null).andExpect(status().isForbidden());

        // plain array as before
        page("/api/admin/requests", admin()).andExpect(jsonPath("$").isArray()).andExpect(jsonPath("$[0].id").value(second));
        page("/api/admin/requests?status=PENDING", admin()).andExpect(jsonPath("$").isArray()).andExpect(jsonPath("$[0].id").value(second));

        // q: pet name or requester name
        ResultActions r = page("/api/admin/requests?page=0&q=" + petName, admin());
        isPage(r, 0, 12);
        r.andExpect(jsonPath("$.totalElements").value(1)).andExpect(jsonPath("$.content[0].id").value(first))
                .andExpect(jsonPath("$.content[0].pet.name").value(petName)).andExpect(jsonPath("$.content[0].user.name").value(person + " Person"));
        page("/api/admin/requests?page=0&q=" + person, admin()).andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].id").value(second));                                      // newest first
        page("/api/admin/requests?page=0&sort=oldest&q=" + person, admin()).andExpect(jsonPath("$.content[0].id").value(first));
        page("/api/admin/requests?page=0&status=PENDING&q=" + person, admin()).andExpect(jsonPath("$.totalElements").value(2));
        page("/api/admin/requests?page=0&status=APPROVED&q=" + person, admin()).andExpect(jsonPath("$.totalElements").value(0));
        isPage(page("/api/admin/requests?page=0&size=80", admin()), 0, 50);

        // visit order: the request with the earlier visit comes first; one without a visit comes last
        call(put("/api/admin/requests/" + second + "/visit"), admin(), "{\"visitDate\":\"2099-01-05T10:00:00\",\"visitPlace\":\"Shelter\"}").andExpect(status().isOk());
        page("/api/admin/requests?page=0&sort=visit&q=" + person, admin())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].id").value(second)).andExpect(jsonPath("$.content[1].id").value(first));
        call(put("/api/admin/requests/" + first + "/visit"), admin(), "{\"visitDate\":\"2099-01-02T10:00:00\",\"visitPlace\":\"Shelter\"}").andExpect(status().isOk());
        page("/api/admin/requests?page=0&sort=visit&q=" + person, admin())
                .andExpect(jsonPath("$.content[0].id").value(first)).andExpect(jsonPath("$.content[1].id").value(second));
        // status=VISIT without a sort: visit order too (as the plain array always did)
        page("/api/admin/requests?page=0&status=VISIT&q=" + person, admin()).andExpect(jsonPath("$.content[0].id").value(first));
        page("/api/admin/requests?page=0&status=VISIT&sort=newest&q=" + person, admin()).andExpect(jsonPath("$.content[0].id").value(second));
    }

    @Test
    void adminUsersAndMessagesPages() throws Exception {
        String email = newEmail("findme");
        newUser("Findme Person", email);
        page("/api/admin/users", admin()).andExpect(jsonPath("$").isArray()).andExpect(jsonPath("$[0].password").doesNotExist());
        ResultActions r = page("/api/admin/users?page=0&q=" + email, admin());
        isPage(r, 0, 12);
        r.andExpect(jsonPath("$.totalElements").value(1)).andExpect(jsonPath("$.content[0].email").value(email))
                .andExpect(jsonPath("$.content[0].password").doesNotExist());
        page("/api/admin/users?page=0&q=" + word("nobody"), admin()).andExpect(jsonPath("$.totalElements").value(0));
        isPage(page("/api/admin/users?page=0&size=1000", admin()), 0, 50);

        String subject = word("Subject");
        call(post("/api/contact"), null, "{\"name\":\"Asha\",\"email\":\"asha@example.com\",\"subject\":\"" + subject
                + "\",\"message\":\"Hello, a test message about paging.\"}").andExpect(status().isOk());
        page("/api/admin/messages", admin()).andExpect(jsonPath("$").isArray()).andExpect(jsonPath("$[0].subject").value(subject));
        r = page("/api/admin/messages?page=0&size=1", admin());
        isPage(r, 0, 1);
        r.andExpect(jsonPath("$.content[0].subject").value(subject));      // newest first
    }

    // ---------- speed: a list is a fixed number of queries, however many rows it has ----------

    private long statements(String url, String token) throws Exception {
        Statistics stats = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
        page(url, token);       // warm: the cached type names are in memory
        long before = stats.getPrepareStatementCount();
        page(url, token);
        return stats.getPrepareStatementCount() - before;
    }

    @Test
    void listsDoNotRunOneQueryPerRow() throws Exception {
        // rows with different owners, adopters and types, so "one query per row" would show
        String a = newUser("Owner One", newEmail("owner1"));
        String b = newUser("Owner Two", newEmail("owner2"));
        for (String token : List.of(a, b)) {
            int id = JsonPath.read(body(call(post("/api/pets"), token, petForm(word("Owned"), "")).andExpect(status().isOk())), "$.id");
            call(put("/api/admin/pets/" + id + "/approve"), admin(), null).andExpect(status().isOk());
            request(token.equals(a) ? b : a, id);
        }
        String admin = admin();
        // public pets: the pets (with type, owner, adopter joined) + the request counts
        assertThat(statements("/api/pets", null)).isLessThanOrEqualTo(2);
        // a page adds the count query
        assertThat(statements("/api/pets?page=0&size=50&status=ALL", null)).isLessThanOrEqualTo(3);
        assertThat(statements("/api/pets/adopted", null)).isEqualTo(1);
        assertThat(statements("/api/stories", null)).isEqualTo(1);
        assertThat(statements("/api/categories", null)).isZero();          // from the cache
        assertThat(statements("/api/pets/cities", null)).isZero();
        assertThat(statements("/api/stats", null)).isZero();
        // logged-in calls: the login filter and the controller each read the caller once, then the list
        long login = statements("/api/notifications/count", admin) - 1;
        assertThat(statements("/api/admin/requests", admin) - login).isLessThanOrEqualTo(1);
        assertThat(statements("/api/admin/requests?page=0&size=50", admin) - login).isLessThanOrEqualTo(2);
        assertThat(statements("/api/admin/pets", admin) - login).isLessThanOrEqualTo(2);
        assertThat(statements("/api/requests/my", a) - login).isLessThanOrEqualTo(1);
        assertThat(statements("/api/favorites", a) - login).isLessThanOrEqualTo(1);
        assertThat(statements("/api/notifications", a) - login).isLessThanOrEqualTo(1);
        assertThat(statements("/api/pets/mine", a) - login).isLessThanOrEqualTo(2);
    }
}
