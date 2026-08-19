package com.pastelarte.pastelarte_api.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import com.pastelarte.pastelarte_api.entities.EstadoProducto;
import java.math.BigDecimal;

public record ProductoPorcionRequestDTO(
        @NotNull @Min(1) Integer porciones,
        @NotNull @DecimalMin("0.00") BigDecimal precioAdicional,
        EstadoProducto estado) { }
