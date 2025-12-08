package com.example.config;

import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.JsonDeserializer;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.module.SimpleModule;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import java.io.IOException;
import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.TimeZone;

@Configuration
public class JacksonConfig {

    @Bean
    public ObjectMapper objectMapper() {
        ObjectMapper mapper = new ObjectMapper();
        SimpleModule module = new SimpleModule();

        // 自定义Date反序列化器，支持多种格式
        module.addDeserializer(Date.class, new JsonDeserializer<Date>() {
            private final SimpleDateFormat format1 = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss");
            private final SimpleDateFormat format2 = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss");
            private final SimpleDateFormat format3 = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'");

            {
                format1.setTimeZone(TimeZone.getTimeZone("GMT+8"));
                format2.setTimeZone(TimeZone.getTimeZone("GMT+8"));
                format3.setTimeZone(TimeZone.getTimeZone("UTC"));
            }

            @Override
            public Date deserialize(JsonParser p, DeserializationContext ctxt) throws IOException {
                String dateStr = p.getText();
                if (dateStr == null || dateStr.isEmpty()) {
                    return null;
                }

                try {
                    // 尝试第一种格式
                    return format1.parse(dateStr);
                } catch (ParseException e1) {
                    try {
                        // 尝试第二种格式（ISO不带毫秒）
                        return format2.parse(dateStr);
                    } catch (ParseException e2) {
                        try {
                            // 尝试第三种格式（ISO带毫秒）
                            return format3.parse(dateStr);
                        } catch (ParseException e3) {
                            throw new IOException("无法解析日期: " + dateStr, e3);
                        }
                    }
                }
            }
        });

        mapper.registerModule(module);
        return mapper;
    }
}
