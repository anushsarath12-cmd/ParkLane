package com.Parking_project.ParkLane.chat.repository;

import com.Parking_project.ParkLane.chat.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, UUID> {
    List<ChatMessage> findByReservationIdOrderByCreatedAtAsc(UUID reservationId);
}
