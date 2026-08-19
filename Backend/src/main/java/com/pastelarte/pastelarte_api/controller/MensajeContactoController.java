package com.pastelarte.pastelarte_api.controller;

import com.pastelarte.pastelarte_api.dto.MensajeContactoRequestDTO;
import com.pastelarte.pastelarte_api.service.MensajeContactoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/mensajes-contacto")
@RequiredArgsConstructor
public class MensajeContactoController {
    private final MensajeContactoService mensajeContactoService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public void enviar(@Valid @RequestBody MensajeContactoRequestDTO request) {
        mensajeContactoService.guardar(request);
    }
}
