package com.pastelarte.pastelarte_api.controller;

import com.pastelarte.pastelarte_api.dto.ArchivoResponseDTO;
import com.pastelarte.pastelarte_api.dto.ProductoEstadoRequestDTO;
import com.pastelarte.pastelarte_api.dto.ProductoPorcionRequestDTO;
import com.pastelarte.pastelarte_api.dto.ProductoPorcionResponseDTO;
import com.pastelarte.pastelarte_api.dto.ProductoRequestDTO;
import com.pastelarte.pastelarte_api.dto.ProductoResponseDTO;
import com.pastelarte.pastelarte_api.service.ArchivoService;
import com.pastelarte.pastelarte_api.service.ProductoPorcionService;
import com.pastelarte.pastelarte_api.service.ProductoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;

@RestController
@RequestMapping("/api/admin/productos")
@RequiredArgsConstructor
public class AdminProductoController {
    private final ProductoService productoService;
    private final ProductoPorcionService productoPorcionService;
    private final ArchivoService archivoService;

    @PostMapping(value = "/imagen", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public ArchivoResponseDTO subirImagen(@RequestPart("archivo") MultipartFile archivo) {
        return new ArchivoResponseDTO(archivoService.guardarImagen(archivo, "productos"));
    }

    @GetMapping
    public List<ProductoResponseDTO> listar() {
        return productoService.listarAdministracion();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProductoResponseDTO crear(@Valid @RequestBody ProductoRequestDTO request) {
        return productoService.crear(request);
    }

    @PutMapping("/{id}")
    public ProductoResponseDTO actualizar(@PathVariable Integer id, @Valid @RequestBody ProductoRequestDTO request) {
        return productoService.actualizar(id, request);
    }

    @PatchMapping("/{id}/estado")
    public ProductoResponseDTO cambiarEstado(@PathVariable Integer id,
                                             @Valid @RequestBody ProductoEstadoRequestDTO request) {
        return productoService.cambiarEstado(id, request.estado());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Integer id) {
        productoService.eliminar(id);
    }

    @PostMapping("/{idProducto}/porciones")
    @ResponseStatus(HttpStatus.CREATED)
    public ProductoPorcionResponseDTO crearPorcion(@PathVariable Integer idProducto,
                                                    @Valid @RequestBody ProductoPorcionRequestDTO request) {
        return productoPorcionService.crear(idProducto, request);
    }

    @PutMapping("/{idProducto}/porciones/{idPorcion}")
    public ProductoPorcionResponseDTO actualizarPorcion(@PathVariable Integer idProducto,
                                                         @PathVariable Integer idPorcion,
                                                         @Valid @RequestBody ProductoPorcionRequestDTO request) {
        return productoPorcionService.actualizar(idProducto, idPorcion, request);
    }

    @PatchMapping("/{idProducto}/porciones/{idPorcion}/estado")
    public ProductoPorcionResponseDTO cambiarEstadoPorcion(@PathVariable Integer idProducto,
                                                            @PathVariable Integer idPorcion,
                                                            @Valid @RequestBody ProductoEstadoRequestDTO request) {
        return productoPorcionService.cambiarEstado(idProducto, idPorcion, request.estado());
    }

    @DeleteMapping("/{idProducto}/porciones/{idPorcion}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminarPorcion(@PathVariable Integer idProducto, @PathVariable Integer idPorcion) {
        productoPorcionService.eliminar(idProducto, idPorcion);
    }
}
