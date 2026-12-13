package com.pawfriends.services;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

// Saves an uploaded pet photo into the "uploads" folder and returns its URL path
@Service
public class FileStorageService {

    @Value("${app.upload-dir}")
    private String uploadDir;

    private static final Set<String> ALLOWED = Set.of("image/jpeg", "image/png", "image/webp");

    public String save(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please choose a photo");
        }
        if (!ALLOWED.contains(file.getContentType())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only JPG, PNG or WEBP photos are allowed");
        }
        try {
            Path folder = Paths.get(uploadDir).toAbsolutePath();
            Files.createDirectories(folder);
            String ext = file.getContentType().equals("image/png") ? ".png"
                    : file.getContentType().equals("image/webp") ? ".webp" : ".jpg";
            String name = UUID.randomUUID() + ext;      // random file name, no clashes
            Files.copy(file.getInputStream(), folder.resolve(name));
            return "/uploads/" + name;
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not save the photo");
        }
    }
}
