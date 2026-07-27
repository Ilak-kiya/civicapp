package com.civic.service;

import com.civic.model.Category;
import com.civic.model.Department;
import com.civic.repository.CategoryRepository;
import com.civic.repository.DepartmentRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class DataSeeder implements CommandLineRunner {

    private final CategoryRepository categoryRepo;
    private final DepartmentRepository departmentRepo;

    public DataSeeder(CategoryRepository categoryRepo, DepartmentRepository departmentRepo) {
        this.categoryRepo = categoryRepo;
        this.departmentRepo = departmentRepo;
    }

    @Override
    public void run(String... args) {
        if (categoryRepo.count() > 0) return;

        // Create departments
        Department roadsDept = departmentRepo.save(Department.builder()
                .name("Roads Department")
                .description("Handles road maintenance, potholes, and infrastructure")
                .categoryLabels("POTHOLE,ROAD_CRACK")
                .escalationHours(48)
                .active(true)
                .build());

        Department waterDept = departmentRepo.save(Department.builder()
                .name("Water Department")
                .description("Handles water supply, leaks, and drainage")
                .categoryLabels("WATER_LEAK,DRAINAGE")
                .escalationHours(24)
                .active(true)
                .build());

        Department electricityDept = departmentRepo.save(Department.builder()
                .name("Electricity Department")
                .description("Handles power outages and street lights")
                .categoryLabels("STREET_LIGHT,POWER_OUTAGE")
                .escalationHours(12)
                .active(true)
                .build());

        Department wasteDept = departmentRepo.save(Department.builder()
                .name("Waste Management")
                .description("Handles garbage collection and waste disposal")
                .categoryLabels("GARBAGE")
                .escalationHours(72)
                .active(true)
                .build());

        Department safetyDept = departmentRepo.save(Department.builder()
                .name("Safety Department")
                .description("Handles safety hazards like tree falls, encroachments")
                .categoryLabels("TREE_FALL,ENCROACHMENT")
                .escalationHours(48)
                .active(true)
                .build());

        // Create categories with AI labels and department mappings
        Category roads = categoryRepo.save(Category.builder()
                .name("Roads").icon("car").color("#FF9500")
                .aiLabel("POTHOLE")
                .department(roadsDept)
                .build());

        Category water = categoryRepo.save(Category.builder()
                .name("Water").icon("water").color("#007AFF")
                .aiLabel("WATER_LEAK")
                .department(waterDept)
                .build());

        categoryRepo.save(Category.builder()
                .name("Electricity").icon("flash").color("#FF3B30")
                .aiLabel("STREET_LIGHT")
                .department(electricityDept)
                .build());

        categoryRepo.save(Category.builder()
                .name("Waste").icon("trash").color("#34C759")
                .aiLabel("GARBAGE")
                .department(wasteDept)
                .build());

        categoryRepo.save(Category.builder()
                .name("Safety").icon("shield").color("#5856D6")
                .aiLabel("TREE_FALL")
                .department(safetyDept)
                .build());

        categoryRepo.save(Category.builder()
                .name("Other").icon("help-circle").color("#8E8E93")
                .aiLabel("OTHER")
                .build());
    }
}
