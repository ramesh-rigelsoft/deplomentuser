package com.rigel.user;

import javax.swing.SwingUtilities;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.SecurityAutoConfiguration;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.scheduling.annotation.EnableScheduling;

//@EnableScheduling
//@SpringBootApplication(exclude = SecurityAutoConfiguration.class)
@SpringBootApplication
public class TodoapptestApplication {

	public static void main(String[] args) {
		SpringApplication.run(TodoapptestApplication.class, args);
	}

}