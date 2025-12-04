package com.example;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
//SpringBoot项目的启动类注释
@SpringBootApplication
//扫描
@MapperScan("com.example.mapper")
public class ActivityApplition {
    public static void main(String[] args) {
        SpringApplication.run(ActivityApplition.class,args);
    }
}
