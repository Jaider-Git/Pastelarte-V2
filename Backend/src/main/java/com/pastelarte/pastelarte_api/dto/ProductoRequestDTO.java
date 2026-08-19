package com.pastelarte.pastelarte_api.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record ProductoRequestDTO(
        @NotBlank @Size(max = 150) String nombre,
        String descripcion,
        @NotBlank @Size(max = 80) String categoria,
        @NotNull @DecimalMin("0.00") BigDecimal precioBase,
        @Size(max = 500) String imagen) { }
