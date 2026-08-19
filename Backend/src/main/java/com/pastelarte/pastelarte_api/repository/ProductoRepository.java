package com.pastelarte.pastelarte_api.repository;

import com.pastelarte.pastelarte_api.entities.EstadoProducto;
import com.pastelarte.pastelarte_api.entities.Producto;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProductoRepository extends JpaRepository<Producto, Integer> {
    List<Producto> findByEstado(EstadoProducto estado);
    List<Producto> findByCategoriaAndEstado(String categoria, EstadoProducto estado);
}
