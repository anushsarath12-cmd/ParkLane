package com.Parking_project.ParkLane.ai.controller;

import com.Parking_project.ParkLane.ai.service.AiService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/ai")
@RequiredArgsConstructor
public class AiController {

    private final AiService aiService;

    @PostMapping("/chat")
    public ResponseEntity<Map<String, String>> chatWithAi(@RequestBody Map<String, String> request) {
        String prompt = request.getOrDefault("prompt", "");
        String response = aiService.getAiResponse(prompt);
        return ResponseEntity.ok(Map.of("response", response));
    }
}
