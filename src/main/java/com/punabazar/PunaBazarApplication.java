package com.punabazar;

import com.punabazar.service.WeeklyReceiptService;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.core.annotation.Order;

@SpringBootApplication
public class PunaBazarApplication {

    public static void main(String[] args) {
        SpringApplication.run(PunaBazarApplication.class, args);
        System.out.println("==========================================================");
        System.out.println("🚩 Pune Bazar WhatsApp Calculator & Ledger System Started!");
        System.out.println("🌐 URL: http://localhost:8086");
        System.out.println("🔑 Default Admin: admin / admin123");
        System.out.println("==========================================================");
    }

    @Bean
    @Order(100)
    public ApplicationRunner magilCleanupRunner(WeeklyReceiptService weeklyReceiptService) {
        return args -> weeklyReceiptService.cleanupStaleMagilStateOnStartup();
    }
}
