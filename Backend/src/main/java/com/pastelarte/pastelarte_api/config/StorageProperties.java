package com.pastelarte.pastelarte_api.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Getter @Setter
@ConfigurationProperties(prefix = "pastelarte.storage")
public class StorageProperties {
    private String basePath = "uploads";
    private long maxFileSizeBytes = 5_242_880;
}
