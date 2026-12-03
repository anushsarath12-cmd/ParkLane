package com.Parking_project.ParkLane.chat.controller;

import com.Parking_project.ParkLane.chat.entity.ChatMessage;
import com.Parking_project.ParkLane.chat.repository.ChatMessageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatMessageRepository chatMessageRepository;

    @GetMapping("/history/{reservationId}")
    public ResponseEntity<List<ChatMessage>> getHistory(@PathVariable UUID reservationId) {
        return ResponseEntity.ok(chatMessageRepository.findByReservationIdOrderByCreatedAtAsc(reservationId));
    }
}
