package com.Parking_project.ParkLane.reservation.repository;

import com.Parking_project.ParkLane.reservation.entity.Reservation;
import com.Parking_project.ParkLane.reservation.entity.ReservationStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface ReservationRepository extends JpaRepository<Reservation, UUID> {

    // Overlap detection query with pessimistic locking
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM Reservation r WHERE r.parkingSpaceId = :parkingSpaceId " +
           "AND r.status IN :activeStatuses " +
           "AND ((r.startTime < :endTime AND r.endTime > :startTime))")
    List<Reservation> findOverlappingReservationsWithLock(@Param("parkingSpaceId") UUID parkingSpaceId,
                                                          @Param("startTime") LocalDateTime startTime,
                                                          @Param("endTime") LocalDateTime endTime,
                                                          @Param("activeStatuses") List<ReservationStatus> activeStatuses);

    List<Reservation> findByRenterId(UUID renterId);
    
    List<Reservation> findByParkingSpaceIdIn(List<UUID> parkingSpaceIds);
}
