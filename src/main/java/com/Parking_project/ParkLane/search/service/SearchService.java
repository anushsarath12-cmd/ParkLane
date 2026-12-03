package com.Parking_project.ParkLane.search.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.geo.Circle;
import org.springframework.data.geo.Distance;
import org.springframework.data.geo.GeoResults;
import org.springframework.data.geo.Point;
import org.springframework.data.redis.connection.RedisGeoCommands;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SearchService {

    private final StringRedisTemplate redisTemplate;
    private static final String PARKING_GEO_KEY = "parking:locations";

    public void indexParkingSpace(UUID spaceId, double latitude, double longitude) {
        Point point = new Point(longitude, latitude);
        redisTemplate.opsForGeo().add(PARKING_GEO_KEY, point, spaceId.toString());
    }

    public void unindexParkingSpace(UUID spaceId) {
        redisTemplate.opsForGeo().remove(PARKING_GEO_KEY, spaceId.toString());
    }

    public List<String> findNearbySpaces(double latitude, double longitude, double radiusKm) {
        Point point = new Point(longitude, latitude);
        Distance distance = new Distance(radiusKm, org.springframework.data.geo.Metrics.KILOMETERS);
        Circle circle = new Circle(point, distance);

        RedisGeoCommands.GeoRadiusCommandArgs args = RedisGeoCommands.GeoRadiusCommandArgs
                .newGeoRadiusArgs()
                .includeDistance()
                .sortAscending();

        GeoResults<RedisGeoCommands.GeoLocation<String>> results = 
                redisTemplate.opsForGeo().radius(PARKING_GEO_KEY, circle, args);

        if (results == null) return List.of();

        return results.getContent().stream()
                .map(result -> result.getContent().getName())
                .collect(Collectors.toList());
    }
}
