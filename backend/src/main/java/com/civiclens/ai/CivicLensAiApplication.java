package com.civiclens.ai;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class CivicLensAiApplication {
    public static void main(String[] args) {
        SpringApplication.run(CivicLensAiApplication.class, args);
    }
}

