package com.Parking_project.ParkLane.ai.service;

import org.springframework.stereotype.Service;

@Service
public class AiService {

    public String getAiResponse(String prompt) {
        String lowerPrompt = prompt.toLowerCase();
        
        if (lowerPrompt.contains("cheap") || lowerPrompt.contains("affordable")) {
            return "I recommend checking the 'Commercial Lot' spaces on 5th Avenue. They typically offer rates under ₹40/hr.";
        } else if (lowerPrompt.contains("airport") || lowerPrompt.contains("flight")) {
            return "For airport parking, we suggest booking at least 24 hours in advance. 'Secure Garage' listings are best for multi-day stays.";
        } else if (lowerPrompt.contains("ev") || lowerPrompt.contains("electric")) {
            return "You can filter your search results for 'EV Charging'. Many modern driveway listings now include Level 2 chargers!";
        } else if (lowerPrompt.contains("hello") || lowerPrompt.contains("hi")) {
            return "Hello! I am your ParkLend AI Assistant. I can help you find cheap parking, EV chargers, or airport deals. What do you need?";
        }
        
        return "I'm your AI Parking Planner! I can help you find the best spots based on your vehicle type, budget, and destination. Could you provide a bit more detail?";
    }
}
