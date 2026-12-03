package com.Parking_project.ParkLane.review.service;

import com.Parking_project.ParkLane.review.entity.Review;
import com.Parking_project.ParkLane.review.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;

    @Transactional
    public Review createReview(UUID parkingSpaceId, UUID reservationId, UUID renterId, Integer rating, String comment) {
        return createReview(parkingSpaceId, reservationId, renterId, rating, comment, null);
    }

    @Transactional
    public Review createReview(UUID parkingSpaceId, UUID reservationId, UUID renterId, Integer rating, String comment, String tags) {
        if (rating < 1 || rating > 5) {
            throw new IllegalArgumentException("Rating must be between 1 and 5");
        }

        // Check if review already exists for this reservation
        reviewRepository.findByReservationId(reservationId).ifPresent(existing -> {
            throw new IllegalArgumentException("A review has already been submitted for this booking.");
        });

        Review review = Review.builder()
                .parkingSpaceId(parkingSpaceId)
                .reservationId(reservationId)
                .renterId(renterId)
                .rating(rating)
                .comment(comment != null && !comment.isBlank() ? comment.trim() : null)
                .tags(tags != null && !tags.isBlank() ? tags.trim() : null)
                .build();

        return reviewRepository.save(review);
    }

    @Transactional(readOnly = true)
    public List<Review> getReviewsForParkingSpace(UUID parkingSpaceId) {
        return reviewRepository.findByParkingSpaceId(parkingSpaceId);
    }
}
