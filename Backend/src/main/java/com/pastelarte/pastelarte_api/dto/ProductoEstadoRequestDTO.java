package com.pastelarte.pastelarte_api.dto;

import com.pastelarte.pastelarte_api.entities.EstadoProducto;
import jakarta.validation.constraints.NotNull;

public record ProductoEstadoRequestDTO(@NotNull EstadoProducto estado) { }
