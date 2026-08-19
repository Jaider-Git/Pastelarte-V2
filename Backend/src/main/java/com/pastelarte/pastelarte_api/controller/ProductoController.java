package com.pastelarte.pastelarte_api.controller;

import com.pastelarte.pastelarte_api.dto.ProductoResponseDTO;
import com.pastelarte.pastelarte_api.service.ArchivoDescarga;
import com.pastelarte.pastelarte_api.service.ArchivoService;
import com.pastelarte.pastelarte_api.service.ProductoService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

@RestController
@RequestMapping("/api/productos")
@RequiredArgsConstructor
public class ProductoController {
    private final ProductoService productoService;
    private final ArchivoService archivoService;

    @GetMapping("/imagenes/{nombre:.+}")
    public ResponseEntity<Resource> verImagen(@PathVariable String nombre) {
        ArchivoDescarga archivo = archivoService.cargarPrivado("productos/" + nombre, "productos");
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(archivo.tipoContenido()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(archivo.nombreArchivo()).build().toString())
                .body(archivo.recurso());
    }

    @GetMapping
    public List<ProductoResponseDTO> listar() {
        return productoService.listarPublicos();
    }

    @GetMapping("/categoria/{categoria}")
    public List<ProductoResponseDTO> listarPorCategoria(@PathVariable String categoria) {
        return productoService.listarPublicosPorCategoria(categoria);
    }

    @GetMapping("/{id}")
    public ProductoResponseDTO buscar(@PathVariable Integer id) {
        return productoService.buscarPublico(id);
    }
}
