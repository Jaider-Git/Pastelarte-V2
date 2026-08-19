package com.pastelarte.pastelarte_api.repository;

import com.pastelarte.pastelarte_api.entities.Rol;
import com.pastelarte.pastelarte_api.entities.RolNombre;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface RolRepository extends JpaRepository<Rol, Integer> {
    Optional<Rol> findByNombre(RolNombre nombre);
}
