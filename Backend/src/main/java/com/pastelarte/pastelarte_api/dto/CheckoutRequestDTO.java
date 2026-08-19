package com.pastelarte.pastelarte_api.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.List;

public record CheckoutRequestDTO(
        @NotBlank String metodoPagoCodigo,
        String referencia,
        @NotBlank @Size(max = 120) String nombreReceptor,
        @NotBlank @Size(max = 30) String telefonoEntrega,
        @NotBlank @Size(max = 255) String direccionEntrega,
        @NotBlank @Size(max = 100) String ciudadEntrega,
        @Size(max = 100) String barrioEntrega,
        @Size(max = 500) String observacionesEntrega,
        @NotEmpty List<@Valid CheckoutDetalleRequestDTO> detalles) { }
