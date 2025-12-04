package com.example.config;

import com.etoak.filter.CrossDomainFilter;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
//配置类的注解
@Configuration
public class MvcConfig implements WebMvcConfigurer {
    @Bean
    public FilterRegistrationBean<CrossDomainFilter> filterFilterRegistrationBean(){
        FilterRegistrationBean<CrossDomainFilter> filter =new FilterRegistrationBean<>();
        filter.setFilter(new CrossDomainFilter());
        filter.addUrlPatterns("/*");
        filter.setOrder(1);
        return filter;
    }
//springBoot配置静态资源访问的方法
    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/pics/**").addResourceLocations("file:C:/upload/activity/");
    }
}
