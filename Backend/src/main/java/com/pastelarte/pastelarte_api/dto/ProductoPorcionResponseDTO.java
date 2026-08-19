package com.pastelarte.pastelarte_api.dto;

import com.pastelarte.pastelarte_api.entities.EstadoProducto;
import java.math.BigDecimal;

public record ProductoPorcionResponseDTO(Integer idProductoPorcion, Integer porciones,
                                          BigDecimal precioAdicional, BigDecimal precioFinal,
                                          EstadoProducto estado) { }
