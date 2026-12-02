package com.koktelo;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class KokteloApplication {

    public static void main(String[] args) {
        SpringApplication.run(KokteloApplication.class, args);
    }
}
