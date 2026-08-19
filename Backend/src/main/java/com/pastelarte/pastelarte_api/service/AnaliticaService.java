package com.pastelarte.pastelarte_api.service;

import com.pastelarte.pastelarte_api.dto.AnaliticaResponseDTO;
import com.pastelarte.pastelarte_api.entities.DetallePedido;
import com.pastelarte.pastelarte_api.entities.EstadoPago;
import com.pastelarte.pastelarte_api.entities.EstadoPedido;
import com.pastelarte.pastelarte_api.entities.Pedido;
import com.pastelarte.pastelarte_api.repository.PedidoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class AnaliticaService {
    private final PedidoRepository pedidoRepository;

    @Transactional(readOnly = true)
    public AnaliticaResponseDTO resumen() {
        YearMonth mesActual = YearMonth.now();
        List<Pedido> ventas = pedidoRepository.findAll().stream()
                .filter(pedido -> pedido.getEstado() != EstadoPedido.CANCELADO)
                .toList();
        List<Pedido> ventasMes = ventas.stream()
                .filter(pedido -> YearMonth.from(pedido.getFecha()).equals(mesActual))
                .toList();

        BigDecimal ingresosTotales = sumarIngresosPagados(ventas);
        BigDecimal ingresosMes = sumarIngresosPagados(ventasMes);
        long pagosPendientes = ventas.stream()
                .filter(pedido -> pedido.getPago() != null && pedido.getPago().getEstado() == EstadoPago.PENDIENTE)
                .count();
        long entregadosMes = ventasMes.stream()
                .filter(pedido -> pedido.getEstado() == EstadoPedido.ENTREGADO)
                .count();

        Map<Integer, Long> cantidades = new HashMap<>();
        Map<Integer, String> nombres = new HashMap<>();
        Map<Integer, Set<Integer>> pedidosPorProducto = new HashMap<>();
        for (Pedido pedido : ventasMes) {
            for (DetallePedido detalle : pedido.getDetalles()) {
                Integer idProducto = detalle.getProducto().getIdProducto();
                cantidades.merge(idProducto, detalle.getCantidad().longValue(), Long::sum);
                nombres.putIfAbsent(idProducto, detalle.getProducto().getNombre());
                pedidosPorProducto.computeIfAbsent(idProducto, id -> new HashSet<>()).add(pedido.getIdPedido());
            }
        }

        Integer idMasVendido = cantidades.keySet().stream()
                .sorted(Comparator.<Integer>comparingLong(cantidades::get).reversed().thenComparingInt(id -> id))
                .findFirst().orElse(null);

        return new AnaliticaResponseDTO(
                ingresosTotales,
                ingresosMes,
                idMasVendido,
                idMasVendido == null ? null : nombres.get(idMasVendido),
                idMasVendido == null ? 0 : cantidades.get(idMasVendido),
                ventasMes.size(),
                pagosPendientes,
                entregadosMes,
                idMasVendido == null ? 0 : pedidosPorProducto.get(idMasVendido).size());
    }

    private BigDecimal sumarIngresosPagados(List<Pedido> pedidos) {
        return pedidos.stream()
                .filter(pedido -> pedido.getPago() != null && pedido.getPago().getEstado() == EstadoPago.PAGADO)
                .map(Pedido::getTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
