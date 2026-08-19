package com.pastelarte.pastelarte_api.repository;

import com.pastelarte.pastelarte_api.entities.MetodoPago;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface MetodoPagoRepository extends JpaRepository<MetodoPago, Integer> {
    Optional<MetodoPago> findByCodigoAndActivoTrue(String codigo);
}
