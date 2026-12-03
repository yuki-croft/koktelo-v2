package com.koktelo.community.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** 게시판(V5 시드: recipes · questions). 이름 · 설명 · 공개 여부는 관리자가 바꾼다. */
@Entity
@Table(name = "boards")
public class Board {

    @Id
    private Long id;

    @Column(nullable = false, unique = true)
    private BoardKey key;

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

    public Long getId() {
        return id;
    }

    public BoardKey getKey() {
        return key;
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
}
