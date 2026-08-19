package com.pastelarte.pastelarte_api.dto;

import java.math.BigDecimal;

public record DetallePedidoResponseDTO(Integer idDetalle, Integer idProducto, String nombreProducto,
                                       Integer idProductoPorcion, Integer cantidad, BigDecimal precioUnitario,
                                       BigDecimal subtotal, String tamano, String sabor, String tipoDecoracion,
                                       String mensaje, String descripcion, String imagen, BigDecimal costoExtra) { }
