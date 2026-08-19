package com.pastelarte.pastelarte_api.service;

import com.pastelarte.pastelarte_api.dto.CheckoutDetalleRequestDTO;
import com.pastelarte.pastelarte_api.dto.CheckoutRequestDTO;
import com.pastelarte.pastelarte_api.dto.PedidoResponseDTO;
import com.pastelarte.pastelarte_api.entities.*;
import com.pastelarte.pastelarte_api.exception.RecursoNoEncontradoException;
import com.pastelarte.pastelarte_api.exception.SolicitudInvalidaException;
import com.pastelarte.pastelarte_api.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class CheckoutService {
    private final ProductoRepository productoRepository;
    private final ProductoPorcionRepository productoPorcionRepository;
    private final MetodoPagoRepository metodoPagoRepository;
    private final PedidoRepository pedidoRepository;
    private final PersonalizacionService personalizacionService;
    private final PedidoService pedidoService;
    private final UsuarioActualService usuarioActualService;
    private final PrecioService precioService;

    @Transactional
    public PedidoResponseDTO crearPedido(CheckoutRequestDTO request) {
        Usuario usuario = usuarioActualService.obtener();
        MetodoPago metodoPago = metodoPagoRepository.findByCodigoAndActivoTrue(request.metodoPagoCodigo().trim().toUpperCase(Locale.ROOT))
                .orElseThrow(() -> new SolicitudInvalidaException("Método de pago no disponible."));
        Pedido pedido = new Pedido();
        pedido.setUsuario(usuario);
        pedido.setFecha(LocalDateTime.now());
        pedido.setEstado(EstadoPedido.PENDIENTE);
        pedido.setTotal(BigDecimal.ZERO);
        pedido.setNombreReceptor(request.nombreReceptor().trim());
        pedido.setTelefonoEntrega(request.telefonoEntrega().trim());
        pedido.setDireccionEntrega(request.direccionEntrega().trim());
        pedido.setCiudadEntrega(request.ciudadEntrega().trim());
        pedido.setBarrioEntrega(normalizarOpcional(request.barrioEntrega()));
        pedido.setObservacionesEntrega(normalizarOpcional(request.observacionesEntrega()));
        BigDecimal total = BigDecimal.ZERO;
        for (CheckoutDetalleRequestDTO item : request.detalles()) {
            Producto producto = productoRepository.findById(item.idProducto())
                    .orElseThrow(() -> new RecursoNoEncontradoException("Producto no encontrado."));
            if (producto.getEstado() != EstadoProducto.ACTIVO) throw new SolicitudInvalidaException("El producto no está activo.");
            ProductoPorcion porcion = obtenerPorcion(producto, item.idProductoPorcion());
            Personalizacion personalizacion = item.personalizacion() == null ? null : personalizacionService.crearDesdeSolicitud(item.personalizacion());
            BigDecimal precioUnitario = precioService.calcularPrecioUnitario(producto, porcion, personalizacion);
            BigDecimal subtotal = precioService.calcularSubtotal(precioUnitario, item.cantidad());
            DetallePedido detalle = new DetallePedido();
            detalle.setPedido(pedido);
            detalle.setProducto(producto);
            detalle.setProductoPorcion(porcion);
            detalle.setPersonalizacion(personalizacion);
            detalle.setCantidad(item.cantidad());
            detalle.setPrecioUnitario(precioUnitario);
            detalle.setSubtotal(subtotal);
            pedido.getDetalles().add(detalle);
            total = total.add(subtotal);
        }
        pedido.setTotal(total);
        Pago pago = new Pago();
        pago.setPedido(pedido);
        pago.setMetodoPago(metodoPago);
        pago.setEstado(EstadoPago.PENDIENTE);
        pago.setReferencia(request.referencia());
        pago.setFecha(LocalDateTime.now());
        pedido.setPago(pago);
        return pedidoService.aResponse(pedidoRepository.save(pedido));
    }

    private ProductoPorcion obtenerPorcion(Producto producto, Integer idPorcion) {
        if (idPorcion == null) return null;
        ProductoPorcion porcion = productoPorcionRepository.findById(idPorcion)
                .orElseThrow(() -> new RecursoNoEncontradoException("Porción no encontrada."));
        if (!porcion.getProducto().getIdProducto().equals(producto.getIdProducto()) || porcion.getEstado() != EstadoProducto.ACTIVO) {
            throw new SolicitudInvalidaException("La porción no es compatible o no está activa.");
        }
        return porcion;
    }

    private String normalizarOpcional(String valor) {
        if (valor == null || valor.isBlank()) return null;
        return valor.trim();
    }
}
