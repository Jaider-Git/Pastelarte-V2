package com.pastelarte.pastelarte_api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UsuarioActualizacionRequestDTO(
        @NotBlank @Size(max = 120) String nombre,
        @Size(max = 255) String direccion,
        @Size(max = 30) String telefono) { }
