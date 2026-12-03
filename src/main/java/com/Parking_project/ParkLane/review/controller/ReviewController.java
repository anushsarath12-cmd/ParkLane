package com.Parking_project.ParkLane.review.controller;

import com.Parking_project.ParkLane.review.entity.Review;
import com.Parking_project.ParkLane.review.service.ReviewService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/reviews")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;

    @PostMapping
    public ResponseEntity<Review> createReview(@RequestParam UUID parkingSpaceId,
                                                @RequestParam UUID reservationId,
                                                @RequestParam UUID renterId,
                                                @RequestParam Integer rating,
                                                @RequestParam(required = false) String comment,
                                                @RequestParam(required = false) String tags) {
        return ResponseEntity.ok(reviewService.createReview(parkingSpaceId, reservationId, renterId, rating, comment, tags));
    }

    @GetMapping("/parking-space/{parkingSpaceId}")
    public ResponseEntity<List<Review>> getReviewsForSpace(@PathVariable UUID parkingSpaceId) {
        return ResponseEntity.ok(reviewService.getReviewsForParkingSpace(parkingSpaceId));
    }
}
