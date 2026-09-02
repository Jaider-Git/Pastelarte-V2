package com.pastelarte.pastelarte_api.service;

import com.pastelarte.pastelarte_api.dto.*;
import com.pastelarte.pastelarte_api.entities.*;
import com.pastelarte.pastelarte_api.exception.RecursoNoEncontradoException;
import com.pastelarte.pastelarte_api.exception.SolicitudInvalidaException;
import com.pastelarte.pastelarte_api.repository.PedidoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PedidoService {
    private final PedidoRepository pedidoRepository;
    private final UsuarioActualService usuarioActualService;

    @Transactional(readOnly = true)
    public List<PedidoResponseDTO> misPedidos() {
        return pedidoRepository.findByUsuario_IdUsuarioAndOcultoClienteFalseOrderByFechaDesc(
                usuarioActualService.obtener().getIdUsuario()).stream().map(this::aResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<PedidoResponseDTO> misPedidosOcultos() {
        return pedidoRepository.findByUsuario_IdUsuarioAndOcultoClienteTrueOrderByFechaDesc(
                usuarioActualService.obtener().getIdUsuario()).stream().map(this::aResponse).toList();
    }

    @Transactional
    public PedidoResponseDTO cambiarVisibilidadPropia(Integer id, boolean oculto) {
        Pedido pedido = buscarEntidad(id);
        if (!pedido.getUsuario().getIdUsuario().equals(usuarioActualService.obtener().getIdUsuario())) {
            throw new RecursoNoEncontradoException("Pedido no encontrado.");
        }
        pedido.setOcultoCliente(oculto);
        return aResponse(pedidoRepository.save(pedido));
    }

    @Transactional(readOnly = true)
    public PedidoResponseDTO buscarPropioOAdmin(Integer id, boolean esAdmin) {
        Pedido pedido = buscarEntidad(id);
        if (!esAdmin && !pedido.getUsuario().getIdUsuario().equals(usuarioActualService.obtener().getIdUsuario())) {
            throw new RecursoNoEncontradoException("Pedido no encontrado.");
        }
        return aResponse(pedido);
    }

    @Transactional(readOnly = true)
    public List<PedidoResponseDTO> listarAdministracion() { return pedidoRepository.findAll().stream().map(this::aResponse).toList(); }

    @Transactional(readOnly = true)
    public String obtenerRutaImagenPersonalizacionAdmin(Integer idPedido, Integer idDetalle) {
        DetallePedido detalle = buscarEntidad(idPedido).getDetalles().stream()
                .filter(item -> item.getIdDetalle().equals(idDetalle))
                .findFirst()
                .orElseThrow(() -> new RecursoNoEncontradoException("Detalle de pedido no encontrado."));
        if (detalle.getPersonalizacion() == null
                || detalle.getPersonalizacion().getImagen() == null
                || detalle.getPersonalizacion().getImagen().isBlank()) {
            throw new RecursoNoEncontradoException("Imagen de referencia no encontrada.");
        }
        return detalle.getPersonalizacion().getImagen();
    }

    @Transactional
    public PedidoResponseDTO cambiarEstadoAdmin(Integer id, EstadoPedido destino) {
        Pedido pedido = buscarEntidad(id);
        if (!transicionPermitida(pedido.getEstado(), destino)) throw new SolicitudInvalidaException("Transición de pedido no permitida.");
        pedido.setEstado(destino);
        return aResponse(pedidoRepository.save(pedido));
    }

    Pedido buscarEntidad(Integer id) {
        return pedidoRepository.findById(id).orElseThrow(() -> new RecursoNoEncontradoException("Pedido no encontrado."));
    }

    public PedidoResponseDTO aResponse(Pedido pedido) {
        List<DetallePedidoResponseDTO> detalles = pedido.getDetalles().stream().map(d -> {
            Personalizacion personalizacion = d.getPersonalizacion();
            return new DetallePedidoResponseDTO(
                    d.getIdDetalle(), d.getProducto().getIdProducto(), d.getProducto().getNombre(),
                    d.getProductoPorcion() == null ? null : d.getProductoPorcion().getIdProductoPorcion(), d.getCantidad(),
                    d.getPrecioUnitario(), d.getSubtotal(),
                    personalizacion == null ? null : personalizacion.getTamano(),
                    personalizacion == null ? null : personalizacion.getSabor(),
                    personalizacion == null ? null : personalizacion.getTipoDecoracion().name(),
                    personalizacion == null ? null : personalizacion.getMensaje(),
                    personalizacion == null ? null : personalizacion.getDescripcion(),
                    personalizacion == null ? null : personalizacion.getImagen(),
                    personalizacion == null ? null : personalizacion.getCostoExtra());
        }).toList();
        Pago pago = pedido.getPago();
        PagoResponseDTO pagoResponse = pago == null ? null : new PagoResponseDTO(pago.getIdPago(), pago.getMetodoPago().getCodigo(),
                pago.getEstado(), pago.getReferencia(), pago.getComprobante(), pago.getFecha());
        int numeroPedidoCliente = Math.toIntExact(pedidoRepository.countByUsuario_IdUsuarioAndIdPedidoLessThanEqual(
                pedido.getUsuario().getIdUsuario(), pedido.getIdPedido()));
        return new PedidoResponseDTO(pedido.getIdPedido(), numeroPedidoCliente,
                pedido.getUsuario().getIdUsuario(), pedido.getUsuario().getNombre(), pedido.getUsuario().getCorreo(),
                pedido.getFecha(), pedido.getEstado(), pedido.getTotal(), pedido.isOcultoCliente(),
                pedido.getNombreReceptor(), pedido.getTelefonoEntrega(), pedido.getDireccionEntrega(),
                pedido.getCiudadEntrega(), pedido.getBarrioEntrega(), pedido.getObservacionesEntrega(),
                detalles, pagoResponse);
    }

    private boolean transicionPermitida(EstadoPedido origen, EstadoPedido destino) {
        if (origen == destino) return false;
        if (destino == EstadoPedido.CANCELADO) return origen == EstadoPedido.PENDIENTE || origen == EstadoPedido.CONFIRMADO || origen == EstadoPedido.EN_PREPARACION;
        return (origen == EstadoPedido.PENDIENTE && destino == EstadoPedido.CONFIRMADO)
                || (origen == EstadoPedido.CONFIRMADO && destino == EstadoPedido.EN_PREPARACION)
                || (origen == EstadoPedido.EN_PREPARACION && destino == EstadoPedido.LISTO)
                || (origen == EstadoPedido.LISTO && destino == EstadoPedido.ENTREGADO);
    }
}
