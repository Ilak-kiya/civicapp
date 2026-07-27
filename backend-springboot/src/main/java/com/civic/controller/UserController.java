package com.civic.controller;

import com.civic.model.User;
import com.civic.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "*")
public class UserController {

    private final UserRepository userRepo;
    private final PasswordEncoder passwordEncoder;

    public UserController(UserRepository userRepo, PasswordEncoder passwordEncoder) {
        this.userRepo = userRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Map<String, String> body) {
        String name = body.get("name");
        String email = body.get("email");
        String password = body.get("password");

        if (name == null || email == null || password == null)
            return ResponseEntity.badRequest().body(Map.of("detail", "All fields required"));

        if (userRepo.existsByEmail(email))
            return ResponseEntity.badRequest().body(Map.of("detail", "Email already registered"));

        User user = User.builder()
                .name(name)
                .email(email)
                .password(passwordEncoder.encode(password))
                .role(com.civic.enums.Role.CITIZEN)
                .active(true)
                .build();
        user = userRepo.save(user);
        return ResponseEntity.ok(Map.of(
            "success", true,
            "message", "Registered successfully",
            "user", Map.of("id", user.getId(), "name", user.getName(), "email", user.getEmail())
        ));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        String email = body.get("email");
        String password = body.get("password");

        Optional<User> found = userRepo.findByEmail(email);
        if (found.isEmpty() || !passwordEncoder.matches(password, found.get().getPassword()))
            return ResponseEntity.badRequest().body(Map.of("detail", "Invalid email or password"));

        User user = found.get();
        return ResponseEntity.ok(Map.of(
            "success", true,
            "message", "Login successful",
            "user", Map.of("id", user.getId(), "name", user.getName(), "email", user.getEmail())
        ));
    }
}