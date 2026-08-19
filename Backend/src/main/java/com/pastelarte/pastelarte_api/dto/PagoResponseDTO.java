package com.pastelarte.pastelarte_api.dto;

import com.pastelarte.pastelarte_api.entities.EstadoPago;
import java.time.LocalDateTime;

public record PagoResponseDTO(Integer idPago, String metodoPagoCodigo, EstadoPago estado,
                               String referencia, String comprobante, LocalDateTime fecha) { }
