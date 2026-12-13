package com.pawfriends.services;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.pawfriends.dto.Forms.StoryForm;
import com.pawfriends.models.Pet;
import com.pawfriends.models.Story;
import com.pawfriends.models.User;
import com.pawfriends.repositories.StoryRepository;

// Happy adoption stories
@Service
public class StoryService {

    @Autowired
    private StoryRepository storyRepository;

    @Autowired
    private PetService petService;

    public List<Story> all() {
        return storyRepository.findAllByOrderByIdDesc();
    }

    // only the person who adopted the pet can write its story
    public Story add(StoryForm form, User user) {
        Pet pet = petService.getPet(form.petId());
        if (pet.getAdoptedBy() == null || !pet.getAdoptedBy().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only write a story for a pet you adopted");
        }
        if (storyRepository.existsByUserAndPet(user, pet)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You already wrote a story for " + pet.getName());
        }
        Story s = new Story();
        s.setPet(pet);
        s.setUser(user);
        s.setText(form.text());
        return storyRepository.save(s);
    }

    public void delete(Integer id) {
        storyRepository.deleteById(id);
    }
}
