package com.koktelo.common.web;

import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** GET /api/v1/health: 서버와 DB 연결 상태. */
@RestController
public class HealthController {

    private static final String DB_UP = "up";
    private static final String DB_DOWN = "down";
    private final JdbcTemplate jdbcTemplate;

    public HealthController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping("/api/v1/health")
    public ResponseEntity<HealthResponse> health() {
        String db = databaseStatus();
        HttpStatus status = DB_UP.equals(db) ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE;
        return ResponseEntity.status(status).body(new HealthResponse("ok", db));
    }

    private String databaseStatus() {
        try {
            jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            return DB_UP;
        } catch (DataAccessException exception) {
            return DB_DOWN;
        }
    }

    public record HealthResponse(String status, String db) {
    }
}
