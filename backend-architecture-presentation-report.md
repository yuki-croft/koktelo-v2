# 콕텔로 백엔드 구조와 발표 설계 보고서

작성일 2026-12-01 · 메인 웹사이트 개발 문서 · Spring Boot 3.5 / Java 21 설계안

이 문서는 당시 발표 설계 초안이다. 현재 제품에서는 보안을 백엔드 필수 기술로 포함하고, 게시글 생성과 도감 등록을 별도 요청으로 처리한다. 실제 구현은 현재 기준 문서를 따른다. [프로젝트 진입점](README.md) · [API 계약](frontend/API-CONTRACT.md)

## 1. 레시피 등록을 중심으로 발표한다

수면 디자인의 바 저널에는 글쓰기와 미리보기가 있다. 현재 등록 버튼은 완료 문구를 보여주고, 레시피의 재료와 분량은 한 입력칸에 받는다. 이 화면을 메인 사이트에서 **재료·분량·단위·잔·제조법을 입력하고, 제출하면 도감 레시피와 바 저널 글을 함께 만드는 기능**으로 구현하자. 기존 `POST /api/v1/recipes` 계약은 두 결과를 `{ post, cocktail }`로 반환한다. 사용자에게 필요한 기능 하나로 HTTP 요청 처리부터 데이터베이스 롤백까지 설명할 수 있다. [수면 글쓰기](page_disign/frontend/site/src/waterline/Journal.tsx#L154) · [레시피 API 계약](page_disign/frontend/src/shared/api/types.ts#L575) · [DB 설계](page_disign/docs/DATABASE.md#4-커뮤니티)

발표의 보조 기능은 **한글 도감 검색**이다. 레시피 등록은 JSON 본문의 UTF-8과 직렬화를, 도감 검색은 URL 쿼리의 퍼센트 인코딩·디코딩을 보여준다. SOP/CORS는 별도 기술 항목으로 다루고, 보안은 이번 발표 범위에서 제외한다. [도감 검색 계약](page_disign/frontend/src/shared/api/types.ts#L245) · [이전 실서비스 전환 보고서](waterline-production-readiness.md)

| 발표 항목 | 적용 위치 | 화면이나 도구에서 보여줄 것 |
|---|---|---|
| 인코딩·디코딩 | 브라우저 쿼리 생성, 서블릿 문자 인코딩, MVC의 JSON 변환 | `유자+진` 검색과 `유자 진 피즈 🍸` 등록·재조회 |
| 서블릿 필터 | `DispatcherServlet` 앞의 인코딩·요청 추적·CORS 처리 | 요청·응답 헤더, CORS `OPTIONS`, `X-Request-Id` |
| 스프링 인터셉터 | MVC가 매핑한 핸들러의 실행 전후 | 어떤 컨트롤러가 처리했는지, 소요 시간과 완료 상태 |
| AOP | 레시피 서비스 메서드의 Spring 프록시 | `@Before`, `@AfterReturning`, `@AfterThrowing`, `@After` 로그 |
| 트랜잭션 | `RecipeService.create(...)` | 정상 등록 시 두 화면에 표시, 실패 시 레시피·재료·게시글이 함께 롤백되는 테스트 |
| 예외 처리 | MVC 예외 변환, AOP 실패 관찰, 필터 단계 예외 기록 | 입력 오류와 쓰기 실패에 대한 적절한 응답과 요청 ID로 찾는 로그 |
| 패키지·구성 | 상위 폴더의 메인 백엔드 모듈 | 소스 트리, 필터·인터셉터 등록 지점, Flyway와 프로필 |

## 2. 요청이 지나가는 순서

```mermaid
flowchart TD
    browser[브라우저 · 수면 글쓰기] --> filter[서블릿 필터 체인 · 요청 ID · UTF-8 · CORS]
    filter -->|preflight이면 응답| browser
    filter -->|실제 API 요청| dispatcher[DispatcherServlet · 요청 매핑]
    dispatcher --> interceptor[HandlerInterceptor · preHandle]
    interceptor --> controller[RecipeController · JSON 역직렬화 · DTO 검증]
    controller --> proxy[Spring 프록시 · AOP 로그와 트랜잭션]
    proxy --> service[RecipeService · 레시피와 게시글 생성]
    service --> db[Repository · PostgreSQL]
    db --> response[커밋 또는 롤백 · 정상 응답 또는 ProblemDetail]
    response --> finish[인터셉터 완료 · 필터 응답 로그]
    finish --> browser
```

그림의 예외 경로 중 컨트롤러 진입 전 DTO 변환에 실패한 요청은 서비스와 DB를 거치지 않는다. MVC는 응답 본문을 작성한 뒤 `afterCompletion`을 호출할 수 있다. `@ResponseBody` 응답은 `postHandle` 이전에 작성될 수 있으므로 응답에 공통 헤더를 추가할 때는 필터에서 미리 설정한다. [DispatcherServlet](https://docs.spring.io/spring-framework/docs/6.2.x/javadoc-api/org/springframework/web/servlet/DispatcherServlet.html) · [HandlerInterceptor](https://docs.spring.io/spring-framework/docs/6.2.x/javadoc-api/org/springframework/web/servlet/HandlerInterceptor.html)

### 서블릿 필터와 문자 처리

서블릿 컨테이너가 필터 체인을 실행한다. 스프링 부트에서는 `FilterRegistrationBean`으로 대상 경로와 순서를 지정할 수 있다. `doFilter`에서 `chain.doFilter` 전후에 요청과 응답을 읽고, 필요한 경우 래퍼로 교체할 수 있다. 여기서는 요청 본문을 읽을 필요가 없다. API에는 **요청 추적 → 문자 인코딩 → CORS → DispatcherServlet** 순서를 목표로 하며, 부트의 자동 등록을 포함한 실제 순서와 중복 등록 여부를 시작 로그로 확인한다. [Spring Boot의 서블릿 필터 등록](https://docs.spring.io/spring-boot/3.5/reference/web/servlet.html)

- **본문과 응답.** 부트의 `CharacterEncodingFilter`를 사용해 본문이나 폼 파라미터를 읽기 전에 문자 인코딩을 설정한다. 브라우저는 UTF-8 JSON 바이트를 보내고, Spring MVC 메시지 컨버터는 JSON을 요청 DTO로 역직렬화한다. 응답 DTO는 반대로 JSON에 직렬화한다. 발표에서는 등록한 한글·이모지가 상세 응답과 DB 조회에서도 같은 값인지 보여준다. [CharacterEncodingFilter](https://docs.spring.io/spring-framework/docs/6.2.x/javadoc-api/org/springframework/web/filter/CharacterEncodingFilter.html) · [JSON 문자 인코딩 규격](https://www.rfc-editor.org/rfc/rfc8259.html#section-8.1)
- **URL 쿼리.** `GET /api/v1/cocktails?q=...`의 값은 프론트에서 `URLSearchParams`로 한 번 인코딩한다. `유자+진`의 리터럴 `+`는 `%2B`로 전송되고, 내장 Tomcat의 URI 인코딩 설정을 거쳐 컨트롤러는 `유자+진`을 받는다. `@RequestParam`으로 받은 값을 서비스에 전달한다. 본문 문자 인코딩과 URI 디코딩은 각각 검증한다. [프로젝트 쿼리 직렬화](page_disign/frontend/src/shared/api/client.ts#L33) · [Spring Boot 문자 및 URI 인코딩 설정](https://docs.spring.io/spring-boot/3.5/appendix/application-properties/)
- **요청 추적.** `RequestTraceFilter`가 요청마다 ID를 생성해 request attribute와 SLF4J MDC에 넣고, 응답 헤더 `X-Request-Id`에 쓴다. 종료 시 HTTP 메서드·경로·응답 상태·소요 시간을 구조화 로그로 남기고 `finally`에서 MDC를 정리한다. 필터 체인에서 처리되지 않은 예외는 예외 이벤트로 기록하고 컨테이너에 다시 전달한다. 이 경우 아직 확정되지 않은 응답 상태를 성공으로 기록하지 않는다. [SLF4J MDC](https://www.slf4j.org/apidocs/org/slf4j/MDC.html)

### SOP와 CORS를 별도 출처에서 확인

출처는 **스킴·호스트·포트**의 조합이다. 로컬 시연에서 브라우저가 `http://localhost:3100`의 프론트 화면을 열고 `http://localhost:8080`의 API를 직접 호출하면 교차 출처가 된다. SOP는 브라우저가 응답을 읽을 수 있는 범위를 제한하고, CORS는 서버가 허용한 출처의 브라우저에 그 범위를 확장한다. SSR 서버에서 백엔드로 보내는 서버 간 요청은 브라우저의 SOP 적용 대상 밖이다. SSR 여부와 CORS 필요 여부는 브라우저가 실제로 호출하는 URL을 기준으로 판단한다. [WHATWG Fetch의 CORS 프로토콜](https://fetch.spec.whatwg.org/#http-cors-protocol)

`WebFilterConfig`에서 `CorsFilter`를 `/api/*`에 등록하고 `CorsConfigurationSource`로 `/api/**`에 해당하는 출처·메서드·헤더를 설정한다. 시연의 허용 출처는 `http://localhost:3100`으로 하고, 시연 API의 `GET`, `POST` 및 요청 헤더 `Content-Type`을 명시한다. `application/json`을 교차 출처로 직접 POST할 때 브라우저가 먼저 보내는 `OPTIONS`를 필터가 처리한다. 그 응답의 `Access-Control-Allow-Origin`과 이어지는 실제 `POST`를 개발자 도구에서 확인한다. 프론트에서 요청 ID를 읽어 오류 화면에 표시한다면 `X-Request-Id`도 노출 헤더에 포함한다. 로컬 화면의 `/api`를 같은 출처에서 프록시하는 배포 구성도 가능하다. [Spring CorsFilter](https://docs.spring.io/spring-framework/docs/6.2.x/javadoc-api/org/springframework/web/filter/CorsFilter.html) · [WHATWG Fetch의 CORS 헤더](https://fetch.spec.whatwg.org/#http-new-header-syntax)

### 스프링 MVC 인터셉터와 예외 처리

`ApiHandlerLogInterceptor`는 Spring 빈으로 두고 `WebMvcConfigurer.addInterceptors`에서 `/api/**`에 적용한다. `DispatcherServlet`이 핸들러를 매핑한 뒤 동작하므로 `preHandle`에서 `HandlerMethod`와 매칭된 경로 패턴을 기록할 수 있다. `postHandle`은 핸들러가 정상 반환한 경우 호출된다. `afterCompletion`에는 이미 실행을 허용한 핸들러 체인의 완료를 기록한다. `@RestControllerAdvice`에서 처리된 예외는 `afterCompletion`의 `ex`가 `null`일 수 있으므로 응답 상태도 함께 본다. CORS 단계에서 응답이 끝난 프리플라이트에는 컨트롤러 로그가 없다. [HandlerInterceptor](https://docs.spring.io/spring-framework/docs/6.2.x/javadoc-api/org/springframework/web/servlet/HandlerInterceptor.html) · [WebMvcConfigurer](https://docs.spring.io/spring-framework/docs/6.2.14/javadoc-api/org/springframework/web/servlet/config/annotation/WebMvcConfigurer.html)

`ApiExceptionHandler`는 `@RestControllerAdvice`에서 MVC 내부 예외를 프로젝트의 `ProblemDetail` 계약으로 바꾼다. 잘못된 JSON이나 필드 검증은 `400`, 참조 레시피·재료 등 리소스 부재는 해당 계약에 맞춰 처리하고, 예상하지 못한 저장 실패는 `500`을 반환한다. 필드 검증 응답에는 `errors`를, 모든 API 오류에는 기존 계약의 `code`를 붙인다. 컨테이너 단계에서 발생한 필터 예외는 해당 필터 또는 서블릿 오류 처리 경로에 맡긴다. 로그의 `requestId`와 브라우저의 `X-Request-Id`를 대조하면 두 경로를 구분할 수 있다. [기존 오류 계약](page_disign/docs/FEATURES.md#8-api-목록-v1-접두사-apiv1) · [Spring MVC 예외 처리](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet/exceptionhandlers.html)

## 3. AOP와 트랜잭션을 배치한다

발표 자료에는 ‘조인트컷’을 **조인 포인트(Join point)**와 **포인트컷(Pointcut)**으로 나눠 설명한다. 조인 포인트는 Spring AOP가 개입할 수 있는 메서드 실행 지점이다. 포인트컷은 그중 어느 실행을 선택할지 지정하는 조건이다. 이 사례의 조인 포인트는 `RecipeService.create(...)` 실행이고, 아래 표현식이 그 메서드를 고른다. 어드바이스는 선택된 실행의 전후에 적용하는 동작이며, `RecipeOperationAspect`에 모은다. [Spring AOP 개념](https://docs.spring.io/spring-framework/reference/6.2/core/aop/introduction-defn.html)

```java
@Pointcut("execution(public * com.koktelo.recipe.service.RecipeService.create(..))")
void createRecipe() {}
```

| 어드바이스 | 레시피 등록에서 하는 일 | 예시 로그 |
|---|---|---|
| `@Before` | 서비스 실행을 시작할 때 등록 시도를 기록한다. | `recipe.create.started` |
| `@AfterReturning` | 정상 반환을 관찰하고 결과의 레시피 ID·게시글 ID를 기록한다. | `recipe.create.returned` |
| `@AfterThrowing` | 프록시 호출에서 전파된 예외의 유형과 요청 ID를 기록한다. 예외는 계속 전파된다. | `recipe.create.failed` |
| `@After` | 정상·실패 모두에서 어드바이스 대상 호출이 끝났음을 기록한다. | `recipe.create.finished` |

로깅 Aspect와 트랜잭션 어드바이스를 함께 적용하면 순서에 따라 관찰 범위가 달라진다. 시연에서는 로깅 Aspect가 트랜잭션 어드바이스를 바깥에서 감싸도록 우선순위를 명시하고, 저장 중 예외와 커밋 시점 예외가 실패로 관찰되는지 테스트한다. `returned`는 관찰한 반환으로 기록하고, 커밋의 증거는 실제 DB 재조회로 제시한다. 로그에는 요청 ID, 작업명, 상태, 소요 시간, 생성된 ID를 남긴다. 레시피 제목과 본문은 화면과 DB 조회에서 확인한다. [트랜잭션 프록시 동작](https://docs.spring.io/spring/reference/6.2/data-access/transaction/declarative/annotations.html) · [Spring AOP 어드바이스](https://docs.spring.io/spring-framework/reference/6.2/core/aop/introduction-defn.html)

`RecipeController`는 요청을 검증한 뒤 별도 Spring 빈인 `RecipeService.create(...)`를 호출한다. 공개 서비스 메서드에 `@Transactional`을 붙인다. 한 트랜잭션에서 `cocktails`, `cocktail_ingredients`, `posts`를 저장하고 `posts.recipe_cocktail_id`로 연결한다. 본문에서 다른 칵테일을 언급한 경우에만 기존 `post_cocktails` 연결을 사용한다. 저장 도중 `RuntimeException`이 전파되면 기본 규칙으로 롤백된다. 체크 예외를 도입하는 작업은 원하는 롤백 조건을 명시한다. 같은 객체 안에서 메서드를 직접 호출하면 프록시를 우회할 수 있으므로 트랜잭션 진입점은 컨트롤러에서 서비스 빈을 통해 호출한다. [프로젝트 DB 설계](page_disign/docs/DATABASE.md#4-커뮤니티) · [Spring `@Transactional` 사용법과 기본 설정](https://docs.spring.io/spring/reference/6.2/data-access/transaction/declarative/annotations.html)

## 4. 상위 폴더에서 개발할 백엔드 구조

상위 폴더를 메인 사이트 작업 기준으로 삼는다. `page_disign/frontend/site/`는 수면 화면의 참고 경로다. 제품 프론트에는 수면 글쓰기와 도감의 필요한 화면을 이식하고, 백엔드는 상위 폴더의 `backend/`에 새로 구성하는 안이다. 패키지는 기능별로 나누고 각 기능의 컨트롤러·서비스·리포지토리도 가까이 둔다. HTTP 공통 처리와 로깅은 공용 패키지에서 관리한다. [백엔드 골격 계획](page_disign/docs/collab/tasks/backlog/B-0001-backend-scaffold.md) · [프로젝트 아키텍처](page_disign/docs/ARCHITECTURE.md#5-저장소-구조)

```text
메인 프로젝트/
├─ waterline-production-readiness.md
├─ backend-architecture-presentation-report.md
├─ frontend/                         제품 프론트 제안 경로
├─ backend/                          새 백엔드 제안 경로
│  ├─ build.gradle.kts
│  └─ src/
│     ├─ main/java/com/koktelo/
│     │  ├─ KokteloApplication.java
│     │  ├─ recipe/
│     │  │  ├─ web/                  RecipeController, 요청·응답 DTO
│     │  │  └─ service/              RecipeService, 레시피 등록 흐름
│     │  ├─ catalog/                 도감 조회, 칵테일·재료, 엔티티·리포지토리
│     │  ├─ community/               게시글, 엔티티·리포지토리
│     │  └─ common/
│     │     ├─ web/config/           WebFilterConfig, WebMvcConfig
│     │     ├─ web/filter/           RequestTraceFilter
│     │     ├─ web/interceptor/      ApiHandlerLogInterceptor
│     │     ├─ web/error/            ApiExceptionHandler
│     │     └─ logging/              RecipeOperationAspect
│     ├─ main/resources/             application.yml, 프로필, db/migration/
│     └─ test/                       HTTP·AOP·DB 롤백 검증
└─ page_disign/                       수면 디자인과 기존 설계 자료
```

- **의존성 방향.** 컨트롤러는 DTO 검증과 HTTP 응답을 담당하고, `RecipeService`가 도감과 커뮤니티의 저장 작업을 조합한다. 각 도메인은 자신의 엔티티와 리포지토리를 소유한다. 서비스가 반환한 값을 응답 DTO로 바꾼다. [저장소의 백엔드 계층 규칙](page_disign/docs/ARCHITECTURE.md#백엔드-계층-규칙)
- **빌드와 설정.** Gradle Kotlin DSL에 MVC·Validation·AOP·Spring Data JPA·PostgreSQL·Flyway·테스트 구성을 추가한다. `application.yml`은 공통 설정, `local`은 8080 포트와 3100 시연 출처, `test`는 테스트 DB와 시연 데이터를 담당한다. 스키마 초기화 기준은 Flyway 마이그레이션으로 통일하고 `ddl-auto=validate`로 엔티티 매핑을 확인한다. 로그 출력 형식은 요청 ID와 이벤트가 함께 보이도록 구성한다. [백엔드 골격 계획](page_disign/docs/collab/tasks/backlog/B-0001-backend-scaffold.md) · [DB 설계](page_disign/docs/DATABASE.md)

## 5. 구현 순서와 발표 검증

1. **백엔드 골격과 도감 조회.** 부트·Flyway·PostgreSQL을 연결하고 대표 칵테일을 넣는다. 브라우저에서 한글 검색을 실행해 Network의 인코딩된 URL과 실제 검색 응답을 보여준다.
2. **HTTP 처리 경계.** 3100 화면에서 8080 API에 직접 JSON POST를 보내 CORS 프리플라이트와 실제 요청을 구분한다. 필터 로그는 두 요청을 관찰할 수 있고, 컨트롤러가 실행된 요청에서만 MVC 핸들러 로그가 나타나는지 확인한다.
3. **레시피 정상 등록.** `유자 진 피즈 🍸`를 등록한다. 제안 응답은 `201 Created`와 `{ post, cocktail }`이다. 해당 게시글과 도감 상세를 각각 열어 한글·이모지·계량을 확인한다. 동일 요청 ID로 필터, 인터셉터, AOP의 로그를 찾아 각 레이어가 무엇을 기록했는지 설명한다.
4. **입력 오류와 롤백을 구분.** 잘못된 입력은 `400`과 필드 오류를 보여주고 서비스 로그가 생기지 않는 것을 확인한다. DB 롤백은 테스트 전용 대역으로 게시글 저장 시점에 `RuntimeException`을 발생시켜 재현한다. 이때 레시피와 재료 INSERT가 먼저 실제 DB에 반영되도록 테스트에서 `flush`한 뒤, 요청 종료 후 별도 트랜잭션으로 조회해 레시피·재료·게시글 행이 모두 없는지 단언한다. AOP 실패 로그와 `500 ProblemDetail`도 같은 요청 ID로 대조한다. 실패 주입은 통합 테스트 구성에만 둔다.
5. **발표 마무리.** 상위 폴더에서 패키지 트리를 열고, 필터의 등록 순서·인터셉터 경로 설정·포인트컷·서비스 트랜잭션 경계를 차례로 확인한다. 기능을 하나 더 추가할 때 `recipe`, `catalog`, `community`, `common` 가운데 어느 패키지를 수정할지 설명한다.

이번 문서는 현재 수면 글쓰기, 기존 API 계약, DB 명세와 Spring 공식 문서를 대조한 설계안이다. 백엔드 생성, 브라우저 시연, DB 롤백 검증은 구현 단계의 작업으로 남아 있다.
