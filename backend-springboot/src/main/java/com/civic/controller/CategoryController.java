package com.civic.controller;

import com.civic.repository.CategoryRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/categories")
@CrossOrigin(origins = "*")
public class CategoryController {

    private final CategoryRepository categoryRepo;

    public CategoryController(CategoryRepository categoryRepo) {
        this.categoryRepo = categoryRepo;
    }

    @GetMapping
    public List<Map<String, String>> getAll() {
        return categoryRepo.findAll().stream()
            .map(c -> Map.of("id", c.getId(), "name", c.getName(), "icon", c.getIcon(), "color", c.getColor()))
            .collect(Collectors.toList());
    }
}
