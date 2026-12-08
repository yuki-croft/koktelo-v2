package com.koktelo.common.config;

import java.util.concurrent.Executor;
import java.util.concurrent.ThreadPoolExecutor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

/**
 * 비동기 · 주기 작업. 자동 답변(EXAONE 호출)은 요청 스레드와 분리된 작은 전용 풀에서 돈다(1-Pager 009 A2).
 * 종료 시 진행 중인 호출을 최대 30초 기다린다(server.shutdown: graceful과 같은 한도).
 */
@Configuration
@EnableAsync
@EnableScheduling
public class AsyncConfig {

    private static final Logger log = LoggerFactory.getLogger(AsyncConfig.class);

    @Bean(name = "mailExecutor")
    public Executor mailExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(1);
        executor.setMaxPoolSize(2);
        executor.setQueueCapacity(50);
        executor.setThreadNamePrefix("password-reset-mail-");
        var discard = new ThreadPoolExecutor.DiscardPolicy();
        executor.setRejectedExecutionHandler((task, pool) -> {
            log.warn("event=password_reset.mail_discarded reason=executor_unavailable");
            discard.rejectedExecution(task, pool);
        });
        executor.setWaitForTasksToCompleteOnShutdown(true);
        executor.setAwaitTerminationSeconds(30);
        executor.initialize();
        return executor;
    }

    @Bean(name = "aiReplyExecutor")
    public Executor aiReplyExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(2);
        executor.setMaxPoolSize(4);
        executor.setQueueCapacity(100);
        executor.setThreadNamePrefix("ai-reply-");
        // 대기열이 가득 차면 버린다. 문의는 이미 저장돼 있고 주기 점검이 다시 집는다(접수 요청을 실패시키지 않음).
        executor.setRejectedExecutionHandler(new ThreadPoolExecutor.DiscardPolicy());
        executor.setWaitForTasksToCompleteOnShutdown(true);
        executor.setAwaitTerminationSeconds(30);
        executor.initialize();
        return executor;
    }

    /**
     * AI 채팅 상담 스트리밍(1-Pager 014). 한 요청이 수십 초 스트림을 붙잡으므로 자동 답변과 풀을 나눈다.
     * 가득 차면 거절하고, 상담 서비스가 503(CHAT_SERVER_BUSY)으로 바로 알린다.
     */
    @Bean(name = "aiChatExecutor")
    public Executor aiChatExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(4);
        executor.setMaxPoolSize(16);
        executor.setQueueCapacity(32);
        executor.setThreadNamePrefix("ai-chat-");
        executor.setWaitForTasksToCompleteOnShutdown(true);
        executor.setAwaitTerminationSeconds(30);
        executor.initialize();
        return executor;
    }
}
