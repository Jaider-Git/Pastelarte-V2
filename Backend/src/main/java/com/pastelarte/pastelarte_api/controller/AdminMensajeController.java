package com.pastelarte.pastelarte_api.controller;

import com.pastelarte.pastelarte_api.dto.MensajeContactoResponseDTO;
import com.pastelarte.pastelarte_api.dto.MensajeLeidoRequestDTO;
import com.pastelarte.pastelarte_api.service.MensajeContactoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/mensajes")
@RequiredArgsConstructor
public class AdminMensajeController {
    private final MensajeContactoService mensajeContactoService;

    @GetMapping
    public List<MensajeContactoResponseDTO> listar() {
        return mensajeContactoService.listarAdministracion();
    }

    @PatchMapping("/{id}/leido")
    public MensajeContactoResponseDTO cambiarLeido(@PathVariable Integer id,
                                                    @Valid @RequestBody MensajeLeidoRequestDTO request) {
        return mensajeContactoService.cambiarLeido(id, request.leido());
    }
}
