package com.pastelarte.pastelarte_api.controller;

import com.pastelarte.pastelarte_api.dto.UsuarioResponseDTO;
import com.pastelarte.pastelarte_api.dto.UsuarioActualizacionRequestDTO;
import jakarta.validation.Valid;
import com.pastelarte.pastelarte_api.service.UsuarioActualService;
import com.pastelarte.pastelarte_api.service.UsuarioService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;

@RestController
@RequestMapping("/api/usuarios")
@RequiredArgsConstructor
public class UsuarioController {
    private final UsuarioActualService usuarioActualService;
    private final UsuarioService usuarioService;

    @GetMapping("/me")
    public UsuarioResponseDTO me() {
        return usuarioService.respuestaBasica(usuarioActualService.obtener());
    }

    @PutMapping("/me")
    public UsuarioResponseDTO actualizarMiPerfil(@Valid @RequestBody UsuarioActualizacionRequestDTO request) {
        return usuarioService.actualizarPropio(usuarioActualService.obtener(), request);
    }
}
