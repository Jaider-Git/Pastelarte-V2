package com.pastelarte.pastelarte_api.dto;

import java.time.LocalDateTime;

public record MensajeContactoResponseDTO(
        Integer idMensaje,
        String nombre,
        String correo,
        String telefono,
        String mensaje,
        LocalDateTime fecha,
        Boolean leido) { }
