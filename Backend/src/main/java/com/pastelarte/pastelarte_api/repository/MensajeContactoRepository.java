package com.pastelarte.pastelarte_api.repository;

import com.pastelarte.pastelarte_api.entities.MensajeContacto;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MensajeContactoRepository extends JpaRepository<MensajeContacto, Integer> {
    List<MensajeContacto> findAllByOrderByFechaDesc();
}
