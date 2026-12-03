package com.Parking_project.ParkLane;

import org.springframework.boot.SpringApplication;

public class TestParkLaneApplication {

	public static void main(String[] args) {
		SpringApplication.from(ParkLaneApplication::main).with(TestcontainersConfiguration.class).run(args);
	}

}
