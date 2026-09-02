package com.pastelarte.pastelarte_api.repository;

import com.pastelarte.pastelarte_api.entities.Pedido;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PedidoRepository extends JpaRepository<Pedido, Integer> {
    List<Pedido> findByUsuario_IdUsuarioAndOcultoClienteFalseOrderByFechaDesc(Integer idUsuario);
    List<Pedido> findByUsuario_IdUsuarioAndOcultoClienteTrueOrderByFechaDesc(Integer idUsuario);
    long countByUsuario_IdUsuarioAndIdPedidoLessThanEqual(Integer idUsuario, Integer idPedido);
}
