package com.rigel.user;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@EnableScheduling
@SpringBootApplication
public class TodoapptestApplication {

	public static void main(String[] args) {
		SpringApplication.run(TodoapptestApplication.class, args);
	}

}