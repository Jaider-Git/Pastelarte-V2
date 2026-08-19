package com.pastelarte.pastelarte_api.controller;

import com.pastelarte.pastelarte_api.dto.PagoResponseDTO;
import com.pastelarte.pastelarte_api.dto.PedidoEstadoRequestDTO;
import com.pastelarte.pastelarte_api.dto.PedidoResponseDTO;
import com.pastelarte.pastelarte_api.service.PagoService;
import com.pastelarte.pastelarte_api.service.PedidoService;
import com.pastelarte.pastelarte_api.service.ArchivoDescarga;
import com.pastelarte.pastelarte_api.service.ArchivoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminPedidoController {
    private final PedidoService pedidoService;
    private final PagoService pagoService;
    private final ArchivoService archivoService;
    @GetMapping("/pedidos") public List<PedidoResponseDTO> listarPedidos() { return pedidoService.listarAdministracion(); }
    @PatchMapping("/pedidos/{id}/estado") public PedidoResponseDTO cambiarEstado(@PathVariable Integer id, @Valid @RequestBody PedidoEstadoRequestDTO request) { return pedidoService.cambiarEstadoAdmin(id, request.estado()); }
    @PostMapping("/pagos/{id}/aprobar") public PagoResponseDTO aprobar(@PathVariable Integer id) { return pagoService.aprobar(id); }
    @PostMapping("/pagos/{id}/rechazar") public PagoResponseDTO rechazar(@PathVariable Integer id) { return pagoService.rechazar(id); }

    @GetMapping("/pagos/{id}/comprobante")
    public ResponseEntity<Resource> verComprobante(@PathVariable Integer id) {
        ArchivoDescarga archivo = pagoService.obtenerComprobanteAdmin(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(archivo.tipoContenido()))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.inline().filename(archivo.nombreArchivo()).build().toString())
                .body(archivo.recurso());
    }

    @GetMapping("/pedidos/{idPedido}/detalles/{idDetalle}/imagen-referencia")
    public ResponseEntity<Resource> verImagenReferencia(@PathVariable Integer idPedido,
                                                        @PathVariable Integer idDetalle) {
        String ruta = pedidoService.obtenerRutaImagenPersonalizacionAdmin(idPedido, idDetalle);
        ArchivoDescarga archivo = archivoService.cargarPrivado(ruta, "personalizaciones");
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(archivo.tipoContenido()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(archivo.nombreArchivo()).build().toString())
                .body(archivo.recurso());
    }
}
