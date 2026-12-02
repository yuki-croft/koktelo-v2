"""도감 데이터 정리 기준. 사용자 결정(2026-12-02)을 코드로 고정한다.

- 제외: 스무디 · 라씨 · 핫초콜릿 · 밀크셰이크처럼 칵테일로 보기 어려운 음료.
  술이 들어간 셰이크(예: Boozy Snickers Milkshake)와 그 밖의 무알코올 음료(펀치 · 레모네이드)는 남긴다.
- 통합: 같은 재료를 가리키는 행을 하나로 합친다. 브랜드와 일반명(예: Baileys ↔ Irish cream)은 별개로 둔다.
"""

# 원본 name_en → 제외 사유. 원본에서 정확히 한 번씩 찾지 못하면 변환을 멈춘다.
EXCLUDED_DRINKS = {
    # 핫초콜릿 · 코코아
    "Castillian Hot Chocolate": "hot-chocolate", "Chocolate Beverage": "hot-chocolate",
    "Chocolate Drink": "hot-chocolate", "Drinking Chocolate": "hot-chocolate",
    "Hot Chocolate to Die for": "hot-chocolate", "Microwave Hot Cocoa": "hot-chocolate",
    "Nuked Hot Chocolate": "hot-chocolate", "Orange Scented Hot Chocolate": "hot-chocolate",
    "Spanish chocolate": "hot-chocolate",
    # 라씨
    "Lassi - A South Indian Drink": "lassi", "Lassi Khara": "lassi", "Lassi Raita": "lassi",
    "Lassi - Sweet": "lassi", "Lassi - Mango": "lassi",
    # 스무디 (과일 · 주스 · 요거트를 블렌더로 간 무알코올 음료)
    "Banana Cantaloupe Smoothie": "smoothie", "Apple Berry Smoothie": "smoothie",
    "Grape lemon pineapple Smoothie": "smoothie", "Kiwi Papaya Smoothie": "smoothie",
    "Mango Orange Smoothie": "smoothie", "Pineapple Gingerale Smoothie": "smoothie",
    "Kill the cold Smoothie": "smoothie", "Apple Karate": "smoothie",
    "Banana Strawberry Shake Daiquiri": "smoothie", "Fruit Flip-Flop": "smoothie",
    "Fruit Shake": "smoothie", "Strawberry Shivers": "smoothie", "Yoghurt Cooler": "smoothie",
    # 무알코올 밀크셰이크
    "Banana Milk Shake": "milkshake", "Banana Strawberry Shake": "milkshake",
    "Just a Moonmint": "milkshake", "Sweet Bananas": "milkshake",
}

# 없어질 재료 id → (남길 재료 id, 사유). 남길 재료의 이름 · 분류를 쓴다.
INGREDIENT_MERGES = {
    203: (1, "White rum = Light rum"),
    47: (5, "Club soda = Soda water"),
    62: (5, "Carbonated water = Soda water"),
    261: (18, "Cherries = Cherry"),
    159: (88, "Whipping cream(액상) = Heavy cream. 토핑용 Whipped cream과 다름"),
    313: (151, "Jagermeister = Jägermeister"),
    293: (157, "Pepper = Black pepper"),
    274: (198, "Whisky = Whiskey"),
    306: (22, "Fresh Lime Juice = Lime juice"),
    305: (29, "Fresh Lemon Juice = Lemon juice"),
    109: (271, "Curacao = Orange Curacao"),
    197: (92, "Sour mix = Sweet and sour mix"),
    331: (282, "Rose's sweetened lime juice = Lime juice cordial"),
    268: (195, "Blackcurrant squash = Blackcurrant cordial"),
    312: (301, "Lillet = Lillet Blanc"),
}

