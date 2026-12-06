package com.koktelo.common.web;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** 스프링 컨테이너가 만든 인터셉터 빈을 주입받아 /api/** 에 등록한다(필터는 서블릿 컨테이너, 인터셉터는 스프링 MVC). */
@Configuration
public class WebMvcConfig implements WebMvcConfigurer {

    private final ApiHandlerLogInterceptor apiHandlerLogInterceptor;

    public WebMvcConfig(ApiHandlerLogInterceptor apiHandlerLogInterceptor) {
        this.apiHandlerLogInterceptor = apiHandlerLogInterceptor;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(apiHandlerLogInterceptor).addPathPatterns("/api/**");
    }
}
