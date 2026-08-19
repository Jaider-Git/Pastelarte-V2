package com.pastelarte.pastelarte_api.dto;

import com.pastelarte.pastelarte_api.entities.TipoDecoracion;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record PersonalizacionCheckoutDTO(
        @Size(max = 100) String tamano,
        @Size(max = 100) String sabor,
        @NotNull TipoDecoracion tipoDecoracion,
        @Size(max = 255) String mensaje,
        String descripcion,
        @Size(max = 500)
        @Pattern(regexp = "^(?!data:).*$", message = "La imagen debe ser una ruta de archivo, no Base64")
        String imagen) { }
