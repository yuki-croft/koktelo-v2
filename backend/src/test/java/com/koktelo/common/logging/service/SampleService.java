package com.koktelo.common.logging.service;

import org.springframework.stereotype.Service;

/** ServiceLoggingAspect 포인트컷(service 패키지의 @Service)에 걸리는 테스트용 서비스. */
@Service
public class SampleService {

    public String echo(String value) {
        return value;
    }

    public void fail() {
        throw new IllegalArgumentException("의도한 실패");
    }
}
