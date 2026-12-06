# 콕텔로 API 컨테이너(Vercel Container Runtime, vercel.json의 services.api).
# 1단계에서 JDK 21로 실행 JAR을 만들고, 2단계는 JRE만 담아 이미지를 작게 유지한다.
# 비밀값은 이미지에 넣지 않는다. 실행 시 Vercel 환경변수로 받는다(.dockerignore가 .env를 제외).

FROM eclipse-temurin:21-jdk AS build
WORKDIR /workspace
# 의존성 캐시: 빌드 설정과 래퍼만 먼저 복사한다.
COPY gradlew settings.gradle.kts build.gradle.kts ./
COPY gradle ./gradle
RUN chmod +x gradlew && ./gradlew --no-daemon dependencies > /dev/null
COPY src ./src
# 테스트는 PC · CI에서 돌린다. 배포 빌드는 JAR만 만든다.
RUN ./gradlew --no-daemon bootJar -x test \
    && cp build/libs/*.jar app.jar

FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --uid 10001 koktelo
COPY --from=build /workspace/app.jar app.jar
USER koktelo
# Vercel 프로젝트 환경변수 PORT=8080과 맞춘다(Vercel 기본은 80, 비루트 사용자는 80을 열 수 없음).
ENV PORT=8080
EXPOSE 8080
# 메모리 한도 안에서 힙을 잡고, 작은 인스턴스에 맞는 GC를 쓴다. 콜드 스타트를 줄이기 위해 JIT 단계를 낮춘다.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -Djava.security.egd=file:/dev/./urandom"
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
