package com.koktelo.common.logging.service;

/** service 패키지에 있지만 @Service가 아닌 final 빈(설정 record 같은 것). 프록시 대상이 아니어야 한다. */
public record SampleSettings(String name) {
}
