package com.pastelarte.pastelarte_api.controller;

import com.pastelarte.pastelarte_api.dto.AnaliticaResponseDTO;
import com.pastelarte.pastelarte_api.service.AnaliticaService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/analitica")
@RequiredArgsConstructor
public class AdminAnaliticaController {
    private final AnaliticaService analiticaService;

    @GetMapping
    public AnaliticaResponseDTO resumen() {
        return analiticaService.resumen();
    }
}
