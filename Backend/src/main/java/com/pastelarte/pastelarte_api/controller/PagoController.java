package com.pastelarte.pastelarte_api.controller;

import com.pastelarte.pastelarte_api.dto.PagoResponseDTO;
import com.pastelarte.pastelarte_api.service.PagoService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/pagos")
@RequiredArgsConstructor
public class PagoController {
    private final PagoService pagoService;

    @PostMapping(value = "/{id}/comprobante", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public PagoResponseDTO subirComprobante(@PathVariable Integer id, @RequestPart("archivo") MultipartFile archivo) {
        return pagoService.subirComprobante(id, archivo);
    }
}
