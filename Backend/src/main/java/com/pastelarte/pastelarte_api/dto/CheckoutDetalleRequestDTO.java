package com.pastelarte.pastelarte_api.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record CheckoutDetalleRequestDTO(
        @NotNull Integer idProducto,
        Integer idProductoPorcion,
        @NotNull @Min(1) Integer cantidad,
        @Valid PersonalizacionCheckoutDTO personalizacion) { }
