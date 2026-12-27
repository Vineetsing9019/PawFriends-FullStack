package com.pawfriends;

import java.time.LocalDate;
import java.time.LocalDateTime;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.pawfriends.models.AdoptionRequest;
import com.pawfriends.models.Category;
import com.pawfriends.models.Pet;
import com.pawfriends.models.Story;
import com.pawfriends.models.User;
import com.pawfriends.repositories.AdoptionRequestRepository;
import com.pawfriends.repositories.CategoryRepository;
import com.pawfriends.repositories.PetRepository;
import com.pawfriends.repositories.StoryRepository;
import com.pawfriends.repositories.UserRepository;

// Runs once when the app starts: if the database is empty AND sample data is switched on, it fills the sample data.
// Switched on by app.seed-demo-data=true: set in application-demo.properties (online demo, H2) and for the tests.
// Off by default, so a real MySQL / Docker database never gets the sample admin with a known password.
// Login pattern: Name -> name@gmail.com -> Name@123   (admin: vineet@gmail.com / Vineet@123)
@Component
public class DemoData implements CommandLineRunner {

    // false while the sample data is being added; WebConfig answers 503 "please wait" until it is true
    public static volatile boolean ready = false;

    @Autowired private UserRepository userRepository;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private PetRepository petRepository;
    @Autowired private AdoptionRequestRepository requestRepository;
    @Autowired private StoryRepository storyRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @Value("${app.seed-demo-data:false}")
    private boolean seedDemoData;

    private static final Logger log = LoggerFactory.getLogger(DemoData.class);

    @Override
    public void run(String... args) {
        if (!seedDemoData || userRepository.count() > 0) {
            ready = true;
            return;         // sample data is off, or the data is already there
        }
        log.info("Paw Friends: empty database, adding the sample data...");

        // ---- users ----
        User vineet = user("Vineet", "ROLE_ADMIN", "9876543200", "Mumbai");
        User amit = user("Amit", "ROLE_USER", "9876543201", "Pune");
        User priya = user("Priya", "ROLE_USER", "9876543202", "Mumbai");
        User sneha = user("Sneha", "ROLE_USER", "9876543203", "Nashik");
        User rohit = user("Rohit", "ROLE_USER", "9876543204", "Thane");
        User pooja = user("Pooja", "ROLE_USER", "9876543205", "Nagpur");
        User karan = user("Karan", "ROLE_USER", "9876543206", "Mumbai");
        User neha = user("Neha", "ROLE_USER", "9876543207", "Pune");
        user("Suresh", "ROLE_USER", "9876543208", "Kolhapur");
        user("Anjali", "ROLE_USER", "9876543209", "Mumbai");

        // ---- categories ----
        Category dog = category("Dog", "🐶", "Loyal and loving companions");
        Category cat = category("Cat", "🐱", "Friendly and playful pets");
        Category bird = category("Bird", "🦜", "Colourful and cheerful friends");
        Category rabbit = category("Rabbit", "🐰", "Cute and gentle pets");
        Category cow = category("Cattle", "🐄", "Cows and bulls that need a farm or gaushala home");
        Category goat = category("Goat", "🐐", "Friendly goats looking for a farm or gaushala home");
        Category hamster = category("Hamster", "🐹", "Tiny pocket pets, easy to care for");

        // ---- pets waiting for a home ----
        Pet bella = pet("Bella", "Indian Dog (Indie)", "2 years", "Female", "Medium", "Brown", dog, "Mumbai", "bella.jpg", true, true,
                "Friendly rescued dog, vaccinated and ready for a loving family. Loves belly rubs and morning walks.");
        Pet tyson = pet("Tyson", "Beagle", "8 months", "Male", "Medium", "Tri-colour", dog, "Pune", "tyson.jpg", true, false,
                "Healthy and curious beagle puppy, loves to sniff around on walks. Good with kids.");
        pet("Misty", "Persian Cat", "3 years", "Female", "Small", "White", cat, "Mumbai", "misty.jpg", true, true,
                "Calm indoor cat with a soft long coat. Loves a warm lap and quiet evenings.");
        Pet mithu = pet("Mithu", "Indian Parrot", "5 months", "Male", "Small", "Green", bird, "Thane", "mithu.jpg", false, false,
                "Young green parrot, already learning to say a few words. Needs a big cage and fresh fruit.");
        pet("Masakalli", "Pigeon", "3 years", "Female", "Small", "Grey", bird, "Mumbai", "masakalli.jpg", false, false,
                "Gentle rescued pigeon, wing fully healed. Happy on a balcony with a small shelter.");
        pet("Mavric", "Golden Retriever", "4 years", "Male", "Large", "Golden", dog, "Pune", "mavric.jpg", true, true,
                "Very gentle and great with children. Knows sit, shake and fetch.");
        pet("Dora", "Siberian Husky", "3 years", "Female", "Large", "Black and white", dog, "Nashik", "dora.jpg", true, false,
                "Energetic and playful, needs daily exercise and a cool home.");
        pet("Bunny", "Netherland Dwarf Rabbit", "1 year", "Female", "Small", "White", rabbit, "Mumbai", "bunny.jpg", false, true,
                "Soft and friendly, loves carrots and green leaves. Litter trained.");
        pet("Rocky", "Labrador", "2 years", "Male", "Large", "Yellow", dog, "Thane", "rocky.jpg", true, true,
                "Happy Labrador who loves to play fetch and swim.");
        pet("Simba", "Rajapalayam", "3 years", "Male", "Large", "White", dog, "Kolhapur", "simba.jpg", true, false,
                "Loyal Indian breed, a great guard dog for a house with a yard.");
        pet("Pillu", "Chippiparai", "1 year", "Male", "Medium", "Fawn", dog, "Nagpur", "pillu.jpg", true, false,
                "Fast and slim Indian breed, very active. Best for a family that runs.");
        Pet rani = pet("Rani", "Mudhol Hound", "2 years", "Female", "Medium", "Fawn", dog, "Pune", "rani.jpg", true, true,
                "Graceful Indian hound, calm at home and quick outside.");
        pet("Tommy", "Kombai", "3 years", "Male", "Medium", "Red-brown", dog, "Mumbai", "tommy.jpg", true, false,
                "Brave and protective, good for a house with a yard.");
        pet("Golu", "Budgie", "1 year", "Male", "Small", "Blue", bird, "Mumbai", "golu.jpg", false, false,
                "Colourful little bird that sings every morning.");
        pet("Tiger", "Indian Cat (Tabby)", "2 years", "Male", "Small", "Striped grey", cat, "Thane", "tiger.jpg", true, true,
                "Playful striped cat, litter trained and loves window seats.");
        pet("Sweety", "Black Labrador", "3 years", "Female", "Large", "Black", dog, "Nashik", "sweety.jpg", true, true,
                "Sweet and calm, loves people and car rides.");
        pet("Lakshmi", "Gir Cow", "4 years", "Female", "Large", "Red and white", cow, "Nashik", "lakshmi.jpg", true, false,
                "Healthy and gentle Gir cow, needs a farm with space.");
        pet("Nandi", "Sahiwal Bull", "10 years", "Male", "Large", "Brown", cow, "Kolhapur", "nandi.jpg", true, false,
                "Old and peaceful, looking for a calm gaushala or farm to retire.");
        pet("Shankar", "Tharparkar Bull", "7 years", "Male", "Large", "White and grey", cow, "Nagpur", "shankar.jpg", true, false,
                "Strong and friendly, used to village life.");
        pet("Zara", "Turkish Angora", "2 years", "Female", "Small", "White", cat, "Pune", "zara.jpg", true, false,
                "Sweet, calm white cat who loves sitting by the window and being brushed.");
        pet("Chikku", "Indian Spitz", "1 year", "Male", "Small", "White", dog, "Thane", "chikku.jpg", true, false,
                "Small, fluffy and full of energy. Loves to play ball and greets everyone at the door.");

        // ---- more pets waiting for a home ----
        pet("Simran", "Persian Cat", "2 years", "Female", "Small", "Cream", cat, "Mumbai", "simran.jpg", true, true,
                "Fluffy long-haired cat, calm and affectionate. Loves a warm lap and gentle brushing.");
        pet("Kaju", "Indian Billi (Domestic)", "1 year", "Male", "Small", "Brown tabby", cat, "Pune", "kaju.jpg", true, false,
                "Playful young street-rescue cat, litter trained and great with children.");
        pet("Mishti", "Siamese Cat", "3 years", "Female", "Small", "Cream and brown", cat, "Thane", "mishti.jpg", true, true,
                "Talkative and loving Siamese, follows you around the house. Happy indoors.");
        pet("Pari", "Maine Coon", "2 years", "Female", "Medium", "Grey", cat, "Nashik", "pari.jpg", true, true,
                "Big, gentle and fluffy. Gets along with other pets and loves a sunny window.");
        pet("Mano", "Indian Cat (Tabby)", "6 months", "Male", "Small", "Striped grey", cat, "Nagpur", "mano.jpg", false, false,
                "Curious little kitten looking for his first family. Full of energy and cuddles.");
        pet("Gauri", "Gir Cow", "3 years", "Female", "Large", "Red and white", cow, "Nashik", "gauri.jpg", true, false,
                "Healthy young Gir cow, very gentle. Needs a farm or gaushala with grazing space.");
        pet("Kapila", "Sahiwal Cow", "5 years", "Female", "Large", "Reddish brown", cow, "Kolhapur", "kapila.jpg", true, false,
                "Calm and friendly dairy cow, used to being hand-fed. Looking for a caring farm home.");
        pet("Bhola", "Tharparkar Bull", "6 years", "Male", "Large", "White and grey", cow, "Pune", "bhola.jpg", true, false,
                "Strong, peaceful bull used to village life. Needs a gaushala or farm to settle in.");
        pet("Pinky", "Budgie", "1 year", "Female", "Small", "Blue and white", bird, "Mumbai", "pinky.jpg", false, false,
                "Cheerful little budgie that chirps all day. Happy with a friend bird and a roomy cage.");
        pet("Cookie", "Cockatiel", "2 years", "Male", "Small", "Grey and yellow", bird, "Thane", "cookie.jpg", false, false,
                "Friendly cockatiel with a sweet whistle. Loves head scratches and fresh millet.");
        pet("Nila", "Lovebird", "1 year", "Female", "Small", "Green and peach", bird, "Pune", "nila.jpg", false, false,
                "Bright, active lovebird. Best adopted in a pair so she always has company.");
        pet("Motu", "Holland Lop Rabbit", "1 year", "Male", "Small", "Brown and white", rabbit, "Mumbai", "motu.jpg", false, true,
                "Round, floppy-eared and very friendly. Litter trained and loves fresh greens.");
        pet("Snowball", "Dutch Rabbit", "2 years", "Female", "Small", "White and black", rabbit, "Nashik", "snowball.jpg", false, true,
                "Gentle and quiet, hops over for a cuddle. A good first pet for a calm home.");
        pet("Meghna", "Osmanabadi Goat", "1 year", "Female", "Medium", "Black", goat, "Kolhapur", "meghna.jpg", true, false,
                "Friendly, well-handled goat kid. Needs a farm or gaushala with other goats.");
        pet("Chhotu", "Jamunapari Goat", "8 months", "Male", "Medium", "White and brown", goat, "Nagpur", "chhotu.jpg", false, false,
                "Playful and curious goat kid who loves to climb. Looking for a farm home.");
        pet("Peanut", "Roborovski Hamster", "6 months", "Male", "Small", "Sandy brown", hamster, "Mumbai", "peanut.jpg", false, false,
                "Tiny, speedy and fun to watch. Needs a safe cage with a wheel and tunnels.");

        // ---- already adopted (for the Adopted Pets page) ----
        Pet henry = adopted("Henry", "German Shepherd", "4 years", "Male", "Large", "Black and tan", dog, "Mumbai", "henry.jpg",
                "Smart and obedient, trained to sit, stay and come.", priya, LocalDate.of(2026, 11, 25));
        Pet coco = adopted("Coco", "Cocker Spaniel", "2 years", "Female", "Medium", "Golden", dog, "Pune", "coco.jpg",
                "Gentle and cuddly, loves children.", amit, LocalDate.of(2026, 10, 12));
        Pet leo = adopted("Leo", "Indian Cat (Silver Tabby)", "1 year", "Male", "Small", "Silver tabby", cat, "Thane", "leo.jpg",
                "Curious striped kitten who follows you everywhere.", rohit, LocalDate.of(2026, 9, 30));
        adopted("Chintu", "Lovebird", "8 months", "Male", "Small", "Green and orange", bird, "Mumbai", "chintu.jpg",
                "Cheerful lovebird, sings when the sun comes up.", pooja, LocalDate.of(2026, 11, 2));
        adopted("Oreo", "Bombay Cat", "3 years", "Male", "Small", "Black", cat, "Mumbai", "oreo.jpg",
                "Sleek black cat who loves to nap in sunny corners. Found a loving home.", rohit, LocalDate.of(2026, 11, 20));
        adopted("Fluffy", "Angora Rabbit", "2 years", "Female", "Small", "White", rabbit, "Pune", "fluffy.jpg",
                "Super soft and gentle, loves being brushed. Happily adopted.", neha, LocalDate.of(2026, 12, 2));
        adopted("Nibbles", "Syrian Hamster", "1 year", "Male", "Small", "Golden", hamster, "Thane", "nibbles.jpg",
                "Friendly golden hamster who loves his wheel. Found a caring family.", pooja, LocalDate.of(2026, 12, 8));
        adopted("Snowy", "Angora Rabbit", "2 years", "Female", "Small", "White", rabbit, "Nashik", "snowy.jpg",
                "Fluffy and calm, loves being brushed.", karan, LocalDate.of(2026, 8, 15));

        // ---- adoption requests ----
        request(amit, tyson, "PENDING", "I have a big house with a garden and would love to adopt Tyson.", "House", "Had pets before", LocalDateTime.of(2026, 12, 1, 10, 30), null);
        request(rohit, rani, "PENDING", "We live near a park and Rani will get daily walks.", "Flat", "First pet", LocalDateTime.of(2026, 12, 5, 18, 0), null);
        request(neha, rani, "PENDING", "My daughter has wanted a dog for years. We are ready.", "House", "Had pets before", LocalDateTime.of(2026, 12, 8, 9, 15), null);
        request(sneha, mithu, "REJECTED", "I want Mithu for my grandparents.", "Flat", "First pet", LocalDateTime.of(2026, 11, 28, 14, 0),
                "A parrot needs daily attention; please visit us first to learn about parrot care.");
        request(priya, henry, "APPROVED", "My family has kept German Shepherds before. Henry will be safe with us.", "House", "Had pets before", LocalDateTime.of(2026, 11, 20, 11, 0),
                "Welcome to the family, Henry!");
        request(amit, coco, "APPROVED", "Coco will have two kids to play with all day.", "House", "Had pets before", LocalDateTime.of(2026, 10, 8, 16, 45), null);
        request(rohit, leo, "APPROVED", "Our last cat passed away, our home misses one.", "Flat", "Had pets before", LocalDateTime.of(2026, 9, 25, 12, 0), null);
        request(karan, bella, "CANCELLED", "I would like to adopt Bella.", "Flat", "First pet", LocalDateTime.of(2026, 11, 10, 8, 0), null);

        // ---- happy stories ----
        story(priya, henry, "Henry settled in within two days. He sleeps next to my son's bed and walks him to the school bus every morning. Adopting him was the best decision we made this year.");
        story(amit, coco, "Coco is the heart of our home now. The kids fight over who gets to feed her. Thank you Paw Friends for making it so simple and free.");
        story(rohit, leo, "Leo is a tiny striped tornado. He broke two cups in the first week and we love him anyway.");

        ready = true;
        log.info("Paw Friends: sample data ready (demo accounts: see the README).");
    }

    private User user(String name, String role, String phone, String city) {
        User u = new User();
        u.setName(name);
        u.setEmail(name.toLowerCase() + "@gmail.com");
        u.setPassword(passwordEncoder.encode(name + "@123"));
        u.setPhone(phone);
        u.setCity(city);
        u.setRole(role);
        u.setVerified(true);
        u.setDemoAccount(true);     // no real emails go to these made-up addresses
        u.setCreatedAt(LocalDateTime.of(2026, 8, 1, 10, 0));   // joined before their sample requests
        return userRepository.save(u);
    }

    private Category category(String name, String icon, String description) {
        Category c = new Category();
        c.setName(name);
        c.setIcon(icon);
        c.setDescription(description);
        return categoryRepository.save(c);
    }

    private Pet pet(String name, String breed, String age, String gender, String size, String color, Category category,
                    String city, String image, boolean vaccinated, boolean neutered, String description) {
        Pet p = new Pet();
        p.setName(name);
        p.setBreed(breed);
        p.setAge(age);
        p.setGender(gender);
        p.setSize(size);
        p.setColor(color);
        p.setCategory(category);
        p.setCity(city);
        p.setImageUrl(image);
        p.setVaccinated(vaccinated);
        p.setNeutered(neutered);
        p.setDescription(description);
        p.setHealthNotes(vaccinated ? "Vaccinated and dewormed. Health check done by our vet." : "Health check done by our vet.");
        p.setStatus("AVAILABLE");
        return petRepository.save(p);
    }

    private Pet adopted(String name, String breed, String age, String gender, String size, String color, Category category,
                        String city, String image, String description, User by, LocalDate date) {
        Pet p = pet(name, breed, age, gender, size, color, category, city, image, true, true, description);
        p.setStatus("ADOPTED");
        p.setAdoptedBy(by);
        p.setAdoptedByName(by.getName());
        p.setAdoptedByCity(by.getCity());
        p.setAdoptedDate(date);
        return petRepository.save(p);
    }

    private void request(User user, Pet pet, String status, String message, String home, String experience, LocalDateTime when, String note) {
        AdoptionRequest r = new AdoptionRequest();
        r.setUser(user);
        r.setPet(pet);
        r.setStatus(status);
        r.setMessage(message);
        r.setHomeType(home);
        r.setExperience(experience);
        r.setHasOtherPets("Had pets before".equals(experience));
        r.setPhone(user.getPhone());
        r.setAddress(user.getCity());
        r.setRequestDate(when);
        r.setAdminNote(note);
        if (!"PENDING".equals(status)) {
            r.setDecisionDate(when.plusDays(2));
        }
        requestRepository.save(r);
    }

    private void story(User user, Pet pet, String text) {
        Story s = new Story();
        s.setUser(user);
        s.setPet(pet);
        s.setText(text);
        storyRepository.save(s);
    }
}
