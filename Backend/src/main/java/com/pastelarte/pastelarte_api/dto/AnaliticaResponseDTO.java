package com.pastelarte.pastelarte_api.dto;

import java.math.BigDecimal;

public record AnaliticaResponseDTO(
        BigDecimal ingresosTotales,
        BigDecimal ingresosMesActual,
        Integer idProductoMasVendidoMes,
        String productoMasVendidoMes,
        long cantidadProductoMasVendidoMes,
        long totalPedidosMes,
        long pagosPendientes,
        long pedidosEntregadosMes,
        long pedidosConProductoMasVendidoMes) { }
