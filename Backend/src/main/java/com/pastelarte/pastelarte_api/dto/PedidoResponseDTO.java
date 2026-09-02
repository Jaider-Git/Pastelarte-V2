package com.pastelarte.pastelarte_api.dto;

import com.pastelarte.pastelarte_api.entities.EstadoPedido;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record PedidoResponseDTO(Integer idPedido, Integer numeroPedidoCliente, Integer idUsuario, String nombreUsuario, String correoUsuario, LocalDateTime fecha,
                                 EstadoPedido estado, BigDecimal total, boolean ocultoCliente,
                                 String nombreReceptor, String telefonoEntrega, String direccionEntrega,
                                 String ciudadEntrega, String barrioEntrega, String observacionesEntrega,
                                 List<DetallePedidoResponseDTO> detalles,
                                 PagoResponseDTO pago) { }
