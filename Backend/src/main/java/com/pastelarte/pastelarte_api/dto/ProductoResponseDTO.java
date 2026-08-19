package com.pastelarte.pastelarte_api.dto;

import com.pastelarte.pastelarte_api.entities.EstadoProducto;
import java.math.BigDecimal;
import java.util.List;

public record ProductoResponseDTO(Integer idProducto, String nombre, String descripcion, String categoria,
                                  BigDecimal precioBase, String imagen, EstadoProducto estado,
                                  List<ProductoPorcionResponseDTO> porciones) { }
