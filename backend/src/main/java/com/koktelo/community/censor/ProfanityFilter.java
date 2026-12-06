package com.koktelo.community.censor;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/**
 * 1차 욕설 필터(1-Pager 022 §2): 유저 게시판의 글 · 댓글을 저장하기 전에 사전에 있는 욕설을 같은 길이의 *로 가린다.
 * 사전은 resources/profanity/{ko,en,allow}.txt. 공식 도감의 칵테일 · 재료 이름(예: Fuzzy Asshole)은
 * 오리지널 이름이라 허용 목록에 더해 글 안에 적혀도 가리지 않는다. 2차 AI 점검(CensorWorker)도 같은 규칙을 따른다.
 */
@Component
public class ProfanityFilter {

    private final ProfanityEngine engine;

    /** 사전 파일만 쓴다(단위 테스트). */
    public ProfanityFilter() {
        this(List.of());
    }

    /** 사전 파일 + 공식 칵테일 · 재료 이름(앱 시작 시 DB에서 한 번 읽음). */
    @Autowired
    public ProfanityFilter(CatalogNames catalogNames) {
        this(catalogNames.load());
    }

    ProfanityFilter(List<String> originalNames) {
        List<String> allowed = new ArrayList<>(load("allow"));
        allowed.addAll(originalNames);
        this.engine = new ProfanityEngine(load("ko"), load("en"), allowed);
    }

    /** 오리지널 이름 안의 말인가(AI가 찾은 표현을 가리기 전에 거른다). */
    public boolean protects(String word) {
        return engine.protects(word);
    }

    public String mask(String text) {
        return engine.mask(text);
    }

    public List<String> maskAll(List<String> texts) {
        return texts.stream().map(engine::mask).toList();
    }

    public boolean contains(String text) {
        return engine.contains(text);
    }

    static List<String> load(String name) {
        String path = "/profanity/" + name + ".txt";
        try (InputStream in = ProfanityFilter.class.getResourceAsStream(path)) {
            if (in == null) {
                throw new IllegalStateException("missing " + path);
            }
            return parse(new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8)).lines().toList());
        } catch (IOException exception) {
            throw new UncheckedIOException(exception);
        }
    }

    /** 빈 줄 · # 주석을 빼고, 비교 형태(소문자 · 공백 없음)로 맞춘다. */
    static List<String> parse(List<String> lines) {
        return lines.stream()
                .map(String::strip)
                .filter(line -> !line.isEmpty() && !line.startsWith("#"))
                .map(line -> line.toLowerCase().replaceAll("\\s+", ""))
                .distinct()
                .toList();
    }
}
