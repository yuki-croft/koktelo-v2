plugins {
    // 로컬에 JDK 21이 없을 때 툴체인을 내려받는다.
    id("org.gradle.toolchains.foojay-resolver-convention") version "0.9.0"
}

rootProject.name = "koktelo-api"
