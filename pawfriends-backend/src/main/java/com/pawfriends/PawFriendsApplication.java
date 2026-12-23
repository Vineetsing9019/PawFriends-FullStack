package com.pawfriends;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

// The app starts here. Run this class in STS: Run As -> Spring Boot App
@SpringBootApplication
@EnableScheduling   // the nightly clean-up in config/CleanupJob
@EnableAsync     // emails about requests are sent in the background
public class PawFriendsApplication {

    public static void main(String[] args) {
        SpringApplication.run(PawFriendsApplication.class, args);
    }
}
