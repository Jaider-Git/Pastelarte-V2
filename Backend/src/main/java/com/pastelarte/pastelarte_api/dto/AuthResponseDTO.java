package com.pastelarte.pastelarte_api.dto;

public record AuthResponseDTO(String token, String tipoToken, UsuarioResponseDTO usuario, String rol) { }
