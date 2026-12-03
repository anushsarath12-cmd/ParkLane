package com.Parking_project.ParkLane.chat.handler;

import com.Parking_project.ParkLane.chat.entity.ChatMessage;
import com.Parking_project.ParkLane.chat.repository.ChatMessageRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

@Component
@RequiredArgsConstructor
public class ChatWebSocketHandler extends TextWebSocketHandler {

    private final ChatMessageRepository chatMessageRepository;
    private final ObjectMapper objectMapper = new ObjectMapper().registerModule(new com.fasterxml.jackson.datatype.jsr310.JavaTimeModule());

    // Map reservationId -> list of active WebSocket sessions
    private final Map<UUID, List<WebSocketSession>> roomSessions = new ConcurrentHashMap<>();
    
    // Map sessionId -> reservationId
    private final Map<String, UUID> sessionToRoom = new ConcurrentHashMap<>();

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        // We'll wait for a JOIN message to map the session
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        JsonNode payload = objectMapper.readTree(message.getPayload());
        String type = payload.has("type") ? payload.get("type").asText() : "";
        UUID reservationId = UUID.fromString(payload.get("reservationId").asText());

        if ("JOIN".equals(type)) {
            roomSessions.computeIfAbsent(reservationId, k -> new CopyOnWriteArrayList<>()).add(session);
            sessionToRoom.put(session.getId(), reservationId);
        } else if ("CHAT".equals(type)) {
            UUID senderId = UUID.fromString(payload.get("senderId").asText());
            String content = payload.get("content").asText();

            // Save to DB
            ChatMessage chatMessage = ChatMessage.builder()
                    .reservationId(reservationId)
                    .senderId(senderId)
                    .content(content)
                    .build();
            chatMessage = chatMessageRepository.save(chatMessage);

            // Broadcast to room
            String responsePayload = objectMapper.writeValueAsString(chatMessage);
            TextMessage responseMessage = new TextMessage(responsePayload);

            List<WebSocketSession> sessions = roomSessions.get(reservationId);
            if (sessions != null) {
                for (WebSocketSession s : sessions) {
                    if (s.isOpen()) {
                        s.sendMessage(responseMessage);
                    }
                }
            }
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
        UUID reservationId = sessionToRoom.remove(session.getId());
        if (reservationId != null) {
            List<WebSocketSession> sessions = roomSessions.get(reservationId);
            if (sessions != null) {
                sessions.remove(session);
            }
        }
    }
}
