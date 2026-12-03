# PARKLEND - ARCHITECTURE

## 1. HIGH-LEVEL VISION
ParkLend is an enterprise-grade parking marketplace platform. It connects Parking Owners with Drivers/Renters.

### Core Stack:
- **Frontend**: React, TypeScript, Vite, React Router, TanStack Query
- **Backend**: Java 25, Spring Boot 4.x, Spring Cloud Gateway, Spring Security
- **Data/Events**: MySQL, Redis, Apache Kafka, AWS S3
- **Infrastructure**: Docker, Kubernetes, AWS EKS, RDS, CI/CD (GitHub Actions)

## 2. SYSTEM BOUNDARIES
- **API Gateway**: Routing, Auth enforcement, Rate Limiting.
- **Identity Service**: OIDC/OAuth2 authentication (Keycloak).
- **User Service**: Profiles and Vehicle management.
- **Parking Service**: Listings, availability, pricing, features.
- **Search Service**: Geospatial search via Redis GEO and MySQL.
- **Reservation Service**: State-machine driven booking with double-booking protection.
- **Payment Service**: Webhooks, idempotency, refunds, owner payouts.
- **Review Service**: Ratings linked to completed bookings.
- **Communication Service**: WebSocket + Redis Pub/Sub for chat.
- **Tracking Service**: Privacy-aware geolocation tracking.
- **Notification Service**: Kafka-driven multi-channel alerts.
- **AI Service**: Planner, Support Chatbot, Recommendation Engine.

## 3. DATABASE ARCHITECTURE
Database-per-service paradigm. MySQL is the authoritative source for transactional data (identity, user, parking, reservation, payment). Redis is used for caching, geo-lookups, and temporary holds.

## 4. COMMUNICATION
- **Synchronous**: REST APIs via API Gateway.
- **Asynchronous**: Domain events via Apache Kafka.
