package com.Parking_project.ParkLane.reservation.controller;

import com.Parking_project.ParkLane.reservation.entity.Reservation;
import com.Parking_project.ParkLane.reservation.service.ReservationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/reservations")
@RequiredArgsConstructor
public class ReservationController {

    private final ReservationService reservationService;

    @PostMapping("/hold")
    public ResponseEntity<Reservation> createHold(@RequestParam UUID parkingSpaceId,
                                                  @RequestParam UUID renterId,
                                                  @RequestParam(required = false) UUID vehicleId,
                                                  @RequestParam String startTime,
                                                  @RequestParam String endTime,
                                                  @RequestParam BigDecimal amount,
                                                  @RequestParam String idempotencyKey) {
        Reservation hold = reservationService.createHold(
                parkingSpaceId,
                renterId,
                vehicleId,
                LocalDateTime.parse(startTime),
                LocalDateTime.parse(endTime),
                amount,
                idempotencyKey
        );
        return ResponseEntity.ok(hold);
    }

    @PostMapping("/{id}/confirm")
    public ResponseEntity<Reservation> confirmReservation(@PathVariable UUID id) {
        return ResponseEntity.ok(reservationService.confirmReservation(id));
    }

    @PostMapping("/{id}/checkin")
    public ResponseEntity<Reservation> checkIn(@PathVariable UUID id) {
        return ResponseEntity.ok(reservationService.checkIn(id));
    }

    @PostMapping("/{id}/checkout")
    public ResponseEntity<Reservation> checkOut(@PathVariable UUID id) {
        return ResponseEntity.ok(reservationService.checkOut(id));
    }

    @GetMapping("/renter/{renterId}")
    public ResponseEntity<java.util.List<Reservation>> getReservationsByRenter(@PathVariable UUID renterId) {
        return ResponseEntity.ok(reservationService.getReservationsByRenter(renterId));
    }

    @GetMapping("/owner/{ownerId}")
    public ResponseEntity<java.util.List<Reservation>> getReservationsByOwner(@PathVariable UUID ownerId) {
        return ResponseEntity.ok(reservationService.getReservationsByOwner(ownerId));
    }

    @GetMapping("/space/{spaceId}")
    public ResponseEntity<java.util.List<Reservation>> getReservationsBySpace(@PathVariable UUID spaceId) {
        return ResponseEntity.ok(reservationService.getReservationsBySpace(spaceId));
    }
}
