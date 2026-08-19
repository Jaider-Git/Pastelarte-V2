package com.pastelarte.pastelarte_api.dto;

import com.pastelarte.pastelarte_api.entities.EstadoPedido;
import jakarta.validation.constraints.NotNull;

public record PedidoEstadoRequestDTO(@NotNull EstadoPedido estado) { }
