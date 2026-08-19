package com.pastelarte.pastelarte_api.dto;

import java.math.BigDecimal;

public record ClienteAdminResponseDTO(
        Integer idUsuario,
        String nombre,
        String correo,
        String telefono,
        String direccion,
        long cantidadPedidos,
        BigDecimal totalHistoricoGastado) { }
