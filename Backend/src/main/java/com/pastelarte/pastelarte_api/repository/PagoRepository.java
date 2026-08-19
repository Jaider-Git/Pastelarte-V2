package com.pastelarte.pastelarte_api.repository;

import com.pastelarte.pastelarte_api.entities.Pago;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface PagoRepository extends JpaRepository<Pago, Integer> {
    Optional<Pago> findByPedido_IdPedido(Integer idPedido);
}
