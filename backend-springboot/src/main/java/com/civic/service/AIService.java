package com.civic.service;

import com.civic.model.Category;
import com.civic.model.Department;
import com.civic.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class AIService {

    private final CategoryRepository categoryRepository;

    @Value("${app.ai.service.url:http://localhost:5000}")
    private String aiServiceUrl;

    private final RestTemplate restTemplate = new RestTemplate();

    /**
     * Classifies an issue description and returns a Category.
     * Falls back to keyword-based classification if AI service is unreachable.
     */
    public Map<String, Object> classifyIssue(String title, String description) {
        try {
            // Try AI microservice
            Map<String, String> request = new HashMap<>();
            request.put("title", title);
            request.put("description", description);

            Map<String, Object> response = restTemplate.postForObject(
                    aiServiceUrl + "/classify", request, Map.class);

            if (response != null && response.containsKey("category")) {
                String aiLabel = (String) response.get("category");
                Double confidence = (Double) response.getOrDefault("confidence", 0.0);
                return findCategoryByAiLabel(aiLabel, confidence);
            }
        } catch (Exception e) {
            log.warn("AI service unavailable, using keyword fallback: {}", e.getMessage());
        }

        // Fallback: keyword-based classification
        return keywordFallback(title, description);
    }

    private Map<String, Object> findCategoryByAiLabel(String aiLabel, Double confidence) {
        Optional<Category> category = categoryRepository.findByAiLabel(aiLabel);

        Map<String, Object> result = new HashMap<>();
        result.put("confidence", confidence);
        result.put("aiLabel", aiLabel);

        if (category.isPresent()) {
            result.put("category", category.get());
            result.put("categoryName", category.get().getName());
            result.put("department", category.get().getDepartment());
        } else {
            result.put("category", null);
            result.put("categoryName", "Other");
            result.put("department", null);
        }

        return result;
    }

    private Map<String, Object> keywordFallback(String title, String description) {
        String text = (title + " " + description).toLowerCase();

        // Keyword mapping
        Map<String, String> keywordMap = new LinkedHashMap<>();
        keywordMap.put("pothole", "POTHOLE");
        keywordMap.put("road", "ROAD_CRACK");
        keywordMap.put("street light", "STREET_LIGHT");
        keywordMap.put("water", "WATER_LEAK");
        keywordMap.put("drainage", "DRAINAGE");
        keywordMap.put("sewage", "DRAINAGE");
        keywordMap.put("garbage", "GARBAGE");
        keywordMap.put("waste", "GARBAGE");
        keywordMap.put("electric", "POWER_OUTAGE");
        keywordMap.put("power", "POWER_OUTAGE");
        keywordMap.put("tree", "TREE_FALL");
        keywordMap.put("encroachment", "ENCROACHMENT");

        String matchedLabel = "OTHER";
        for (Map.Entry<String, String> entry : keywordMap.entrySet()) {
            if (text.contains(entry.getKey())) {
                matchedLabel = entry.getValue();
                break;
            }
        }

        return findCategoryByAiLabel(matchedLabel, 0.5);
    }
}