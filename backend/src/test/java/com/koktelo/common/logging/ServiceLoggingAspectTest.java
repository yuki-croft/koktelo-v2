package com.koktelo.common.logging;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.koktelo.common.logging.service.SampleService;
import com.koktelo.common.logging.service.SampleSettings;
import org.junit.jupiter.api.Test;
import org.springframework.aop.support.AopUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.EnableAspectJAutoProxy;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;

/**
 * 회귀 테스트(2026-12-02): 애스펙트 순서를 HIGHEST_PRECEDENCE로 두면
 * ExposeInvocationInterceptor보다 먼저 실행되어 모든 서비스 호출이
 * "No MethodInvocation found"(500)로 실패했다. DB 없이 프록시 호출만 확인한다.
 * 회귀 테스트(2026-12-02): 포인트컷이 패키지만 보던 때 service 패키지의 설정 record를 프록시하려다
 * "Cannot subclass final class"로 기동이 실패했다.
 */
@SpringJUnitConfig(ServiceLoggingAspectTest.Config.class)
class ServiceLoggingAspectTest {

    @Autowired
    private SampleService service;

    @Autowired
    private SampleSettings settings;

    @Test
    void advisedServiceCallReturnsNormally() {
        assertThat(AopUtils.isAopProxy(service)).isTrue();
        assertThat(service.echo("모히토")).isEqualTo("모히토");
    }

    @Test
    void serviceExceptionStillPropagatesUnchanged() {
        assertThatThrownBy(service::fail).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void finalNonServiceBeanInServicePackageIsNotProxied() {
        assertThat(AopUtils.isAopProxy(settings)).isFalse();
        assertThat(settings.name()).isEqualTo("설정");
    }

    @Configuration
    @EnableAspectJAutoProxy(proxyTargetClass = true)
    @Import({ServiceLoggingAspect.class, SampleService.class})
    static class Config {
        @Bean
        SampleSettings sampleSettings() {
            return new SampleSettings("설정");
        }
    }
}
