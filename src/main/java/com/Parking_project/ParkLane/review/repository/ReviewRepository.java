package com.Parking_project.ParkLane.review.repository;

import com.Parking_project.ParkLane.review.entity.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ReviewRepository extends JpaRepository<Review, UUID> {
    List<Review> findByParkingSpaceId(UUID parkingSpaceId);
    List<Review> findByRenterId(UUID renterId);
    Optional<Review> findByReservationId(UUID reservationId);
}
