package com.pastelarte.pastelarte_api.dto;

public record UsuarioResponseDTO(Integer idUsuario, String nombre, String correo, String direccion,
                                  String telefono, String rol) { }
