package com.pastelarte.pastelarte_api.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record LoginRequestDTO(@NotBlank @Email String correo, @NotBlank String contrasena) { }
