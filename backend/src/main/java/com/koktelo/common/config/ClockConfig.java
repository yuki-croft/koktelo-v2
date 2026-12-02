package com.koktelo.common.config;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** 시각은 UTC Clock 하나에서 얻는다. DB는 TIMESTAMPTZ, API는 ISO 8601(UTC)이다. 테스트는 고정 Clock으로 바꾼다. */
@Configuration
public class ClockConfig {

    @Bean
    public Clock clock() {
        return Clock.systemUTC();
    }
}
