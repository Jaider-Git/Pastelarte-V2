package com.pastelarte.pastelarte_api.dto;

import jakarta.validation.constraints.NotNull;

public record MensajeLeidoRequestDTO(@NotNull Boolean leido) { }
