# Vercel Container Runtime(베타)용 백엔드 이미지. 루트 vercel.json의 api 서비스가 이 파일을 빌드한다.
# 1단계: JDK 21로 실행용 jar를 만든다(테스트는 PC · CI에서 돌리므로 여기서는 건너뛴다).
FROM eclipse-temurin:21-jdk AS build
WORKDIR /workspace
COPY gradlew settings.gradle.kts build.gradle.kts ./
COPY gradle gradle
RUN chmod +x gradlew && ./gradlew --no-daemon dependencies > /dev/null
COPY src src
RUN ./gradlew --no-daemon bootJar -x test && cp build/libs/*.jar app.jar

# 2단계: JRE만 담아 이미지를 작게 유지하고, root가 아닌 사용자로 실행한다.
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --uid 10001 koktelo
COPY --from=build /workspace/app.jar app.jar
USER koktelo
# Vercel 함수는 1 vCPU(Hobby 2GB): 메모리의 75%를 힙으로, CPU 1개에 맞는 SerialGC를 쓴다.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+UseSerialGC"
# 포트는 Vercel 프로젝트 환경변수 PORT(=8080)로 맞춘다. application.yml이 ${PORT:8080}을 읽는다.
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
