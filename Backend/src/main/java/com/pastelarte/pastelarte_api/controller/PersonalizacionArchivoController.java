package com.pastelarte.pastelarte_api.controller;

import com.pastelarte.pastelarte_api.dto.ArchivoResponseDTO;
import com.pastelarte.pastelarte_api.service.ArchivoService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/personalizaciones")
@RequiredArgsConstructor
public class PersonalizacionArchivoController {
    private final ArchivoService archivoService;

    @PostMapping(value = "/imagen-referencia", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ArchivoResponseDTO subirImagenReferencia(@RequestPart("archivo") MultipartFile archivo) {
        return new ArchivoResponseDTO(archivoService.guardarImagen(archivo, "personalizaciones"));
    }
}
