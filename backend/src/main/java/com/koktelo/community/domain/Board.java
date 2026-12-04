package com.koktelo.community.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * 게시판. V5 시드(recipes · questions)에 관리자가 이어서 추가한다(1-Pager 017).
 * 키 · 종류는 만든 뒤 바꾸지 않고, 이름 · 설명 · 공개 여부만 관리자가 바꾼다.
 */
@Entity
@Table(name = "boards")
public class Board {

    /** 게시판 키 형식: 영문 소문자로 시작, 소문자 · 숫자 · 하이픈 2~20자(V11 ck_boards_key와 같다) */
    public static final String KEY_PATTERN = "[a-z][a-z0-9-]{1,19}";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String key;

    @Column(nullable = false)
    private BoardKind kind;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String description;

    @Column(nullable = false)
    private boolean enabled;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    protected Board() {
    }

    public static Board create(String key, BoardKind kind, String name, String description, int sortOrder) {
        Board board = new Board();
        board.key = key;
        board.kind = kind;
        board.name = name;
        board.description = description;
        board.enabled = true;
        board.sortOrder = sortOrder;
        return board;
    }

    public Long getId() {
        return id;
    }

    public String getKey() {
        return key;
    }

    public BoardKind getKind() {
        return kind;
    }

    public boolean isRecipe() {
        return kind == BoardKind.RECIPE;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    /** 표시 이름 · 설명 · 사용 여부만 바꾼다. 키 · 종류 · 순서는 고정이다. */
    public void update(String name, String description, boolean enabled) {
        this.name = name;
        this.description = description;
        this.enabled = enabled;
    }
}
