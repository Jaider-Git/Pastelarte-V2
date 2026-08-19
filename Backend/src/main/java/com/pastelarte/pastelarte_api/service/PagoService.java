package com.pastelarte.pastelarte_api.service;

import com.pastelarte.pastelarte_api.dto.PagoResponseDTO;
import com.pastelarte.pastelarte_api.entities.*;
import com.pastelarte.pastelarte_api.exception.RecursoNoEncontradoException;
import com.pastelarte.pastelarte_api.exception.SolicitudInvalidaException;
import com.pastelarte.pastelarte_api.repository.PagoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class PagoService {
    private final PagoRepository pagoRepository;
    private final UsuarioActualService usuarioActualService;
    private final ArchivoService archivoService;

    @Transactional
    public PagoResponseDTO subirComprobante(Integer idPago, MultipartFile archivo) {
        Pago pago = buscar(idPago);
        if (!pago.getPedido().getUsuario().getIdUsuario().equals(usuarioActualService.obtener().getIdUsuario())) throw new RecursoNoEncontradoException("Pago no encontrado.");
        if (!"NEQUI".equals(pago.getMetodoPago().getCodigo()) || pago.getEstado() == EstadoPago.PAGADO) throw new SolicitudInvalidaException("No se puede adjuntar comprobante a este pago.");
        pago.setComprobante(archivoService.guardarImagen(archivo, "comprobantes"));
        pago.setEstado(EstadoPago.PENDIENTE);
        return aResponse(pagoRepository.save(pago));
    }

    @Transactional
    public PagoResponseDTO aprobar(Integer idPago) {
        Pago pago = buscar(idPago);
        if (pago.getEstado() != EstadoPago.PENDIENTE) throw new SolicitudInvalidaException("Solo se pueden aprobar pagos pendientes.");
        pago.setEstado(EstadoPago.PAGADO);
        pago.getPedido().setEstado(EstadoPedido.CONFIRMADO);
        return aResponse(pagoRepository.save(pago));
    }

    @Transactional
    public PagoResponseDTO rechazar(Integer idPago) {
        Pago pago = buscar(idPago);
        if (pago.getEstado() != EstadoPago.PENDIENTE) throw new SolicitudInvalidaException("Solo se pueden rechazar pagos pendientes.");
        pago.setEstado(EstadoPago.RECHAZADO);
        pago.getPedido().setEstado(EstadoPedido.PENDIENTE);
        return aResponse(pagoRepository.save(pago));
    }

    @Transactional(readOnly = true)
    public ArchivoDescarga obtenerComprobanteAdmin(Integer idPago) {
        Pago pago = buscar(idPago);
        return archivoService.cargarPrivado(pago.getComprobante(), "comprobantes");
    }

    private Pago buscar(Integer id) { return pagoRepository.findById(id).orElseThrow(() -> new RecursoNoEncontradoException("Pago no encontrado.")); }
    private PagoResponseDTO aResponse(Pago pago) { return new PagoResponseDTO(pago.getIdPago(), pago.getMetodoPago().getCodigo(), pago.getEstado(), pago.getReferencia(), pago.getComprobante(), pago.getFecha()); }
}
