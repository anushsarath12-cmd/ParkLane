package com.Parking_project.ParkLane.notification.service;

import com.Parking_project.ParkLane.notification.entity.Notification;
import com.Parking_project.ParkLane.notification.repository.NotificationRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class KafkaConsumerService {

    private final NotificationRepository notificationRepository;
    private final ObjectMapper objectMapper = new ObjectMapper().registerModule(new com.fasterxml.jackson.datatype.jsr310.JavaTimeModule());

    @KafkaListener(topics = "parklane.reservations.events", groupId = "parklane-notification-group")
    public void consumeReservationEvent(String message) {
        log.info("Received Kafka Event: {}", message);
        try {
            JsonNode root = objectMapper.readTree(message);
            String eventType = root.path("eventType").asText();
            UUID renterId = UUID.fromString(root.path("renterId").asText());
            UUID ownerId = UUID.fromString(root.path("ownerId").asText());
            String spaceId = root.path("parkingSpaceId").asText();

            if ("RESERVATION_CONFIRMED".equals(eventType)) {
                // Notify Renter
                notificationRepository.save(Notification.builder()
                        .userId(renterId)
                        .title("Booking Confirmed!")
                        .message("Your payment was successful and space " + spaceId.substring(0, 8) + " is confirmed.")
                        .build());
                // Notify Owner
                notificationRepository.save(Notification.builder()
                        .userId(ownerId)
                        .title("New Booking!")
                        .message("Your space " + spaceId.substring(0, 8) + " has been booked. Check your Incoming Reservations.")
                        .build());
            }

        } catch (Exception e) {
            log.error("Failed to process Kafka message", e);
        }
    }
}
