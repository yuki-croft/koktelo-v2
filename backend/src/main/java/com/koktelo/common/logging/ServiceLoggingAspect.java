package com.koktelo.common.logging;

import org.aspectj.lang.JoinPoint;
import org.aspectj.lang.annotation.After;
import org.aspectj.lang.annotation.AfterReturning;
import org.aspectj.lang.annotation.AfterThrowing;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Before;
import org.aspectj.lang.annotation.Pointcut;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * AOP: 서비스 계층 public 메서드의 실행(조인 포인트)을 포인트컷으로 골라 시작 · 정상 반환 · 예외 · 종료를 기록한다.
 * 순서: 트랜잭션 어드바이스(LOWEST_PRECEDENCE)보다 바깥에서 감싸야 커밋 시점 예외도 실패로 관찰된다.
 * 단, HIGHEST_PRECEDENCE를 주면 Spring 내부 ExposeInvocationInterceptor(HIGHEST_PRECEDENCE + 1)보다 먼저 실행되어
 * 모든 호출이 "No MethodInvocation found"로 실패한다(2026-12-02 장애). 그래서 둘 사이 값인 ASPECT_ORDER를 쓴다.
 * 대상은 service 패키지의 @Service 빈으로 한정한다. 패키지만 보면 같은 패키지의 설정 record(final)까지
 * 프록시하려다 기동이 실패한다(2026-12-02, PasswordResetProperties).
 * 인자와 반환값은 개인정보가 섞일 수 있어 남기지 않는다. 요청 ID는 MDC로 로그 줄마다 붙는다.
 */
@Aspect
@Component
@Order(ServiceLoggingAspect.ASPECT_ORDER)
public class ServiceLoggingAspect {

    /** ExposeInvocationInterceptor보다 뒤, 트랜잭션 어드바이스보다 앞(바깥). */
    static final int ASPECT_ORDER = Ordered.LOWEST_PRECEDENCE - 100;

    private static final Logger log = LoggerFactory.getLogger(ServiceLoggingAspect.class);

    @Pointcut("execution(public * com.koktelo..service..*(..)) && @within(org.springframework.stereotype.Service)")
    void serviceOperation() {
    }

    @Before("serviceOperation()")
    public void started(JoinPoint joinPoint) {
        log.debug("event=service.started operation={}", operation(joinPoint));
    }

    @AfterReturning("serviceOperation()")
    public void returned(JoinPoint joinPoint) {
        log.debug("event=service.returned operation={}", operation(joinPoint));
    }

    @AfterThrowing(pointcut = "serviceOperation()", throwing = "exception")
    public void failed(JoinPoint joinPoint, Throwable exception) {
        log.warn("event=service.failed operation={} type={}", operation(joinPoint), exception.getClass().getName());
    }

    @After("serviceOperation()")
    public void finished(JoinPoint joinPoint) {
        log.debug("event=service.finished operation={}", operation(joinPoint));
    }

    private static String operation(JoinPoint joinPoint) {
        return joinPoint.getSignature().getDeclaringType().getSimpleName() + "#" + joinPoint.getSignature().getName();
    }
}
