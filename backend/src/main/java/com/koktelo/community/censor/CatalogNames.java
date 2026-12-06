package com.koktelo.community.censor;

import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * 욕설 필터가 건드리지 않을 오리지널 이름(1-Pager 022): 공식 도감 칵테일 이름(한 · 영)과 재료 이름(한 · 영).
 * 유저 레시피(source = community)의 이름은 넣지 않는다 — 그건 검사 대상이다.
 * DB를 읽지 못하면 사전 파일만으로 동작한다(빈 목록).
 */
@Component
public class CatalogNames {

    private static final Logger log = LoggerFactory.getLogger(CatalogNames.class);
    private static final String SQL = """
            SELECT name_ko FROM koktelo.cocktails WHERE source = 'official'
            UNION SELECT name_en FROM koktelo.cocktails WHERE source = 'official' AND name_en IS NOT NULL
            UNION SELECT name_ko FROM koktelo.ingredients
            UNION SELECT name_en FROM koktelo.ingredients
            """;

    private final JdbcTemplate jdbc;

    public CatalogNames(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    List<String> load() {
        try {
            List<String> names = jdbc.queryForList(SQL, String.class);
            log.info("event=profanity.original_names count={}", names.size());
            return names;
        } catch (DataAccessException exception) {
            log.warn("event=profanity.original_names_failed type={}", exception.getClass().getName());
            return List.of();
        }
    }
}
