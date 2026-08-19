package com.pastelarte.pastelarte_api.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record MensajeContactoRequestDTO(
        @NotBlank @Size(max = 120) String nombre,
        @NotBlank @Email String correo,
        @Size(max = 30) String telefono,
        @NotBlank String mensaje) { }
