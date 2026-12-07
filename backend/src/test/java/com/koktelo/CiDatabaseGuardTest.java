package com.koktelo;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;

/** CI(GitHub Actions는 CI=true)에서는 DB 통합 테스트용 DB 주소가 반드시 있어야 한다(1-Pager 026). */
@EnabledIfEnvironmentVariable(named = "CI", matches = "true")
class CiDatabaseGuardTest {

    @Test
    void integrationDatabaseIsConfigured() {
        assertThat(System.getenv("KOKTELO_IT_DB_URL"))
                .as("CI에서는 KOKTELO_IT_DB_URL이 있어야 DB 통합 테스트가 실행돼요")
                .isNotBlank();
    }
}
