package com.pastelarte.pastelarte_api.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Getter
@Setter
@ConfigurationProperties(prefix = "pastelarte.jwt")
public class JwtProperties {
    private String secret;
    private long expirationMs;
}
