package com.pastelarte.pastelarte_api.repository;

import com.pastelarte.pastelarte_api.entities.ProductoPorcion;
import com.pastelarte.pastelarte_api.entities.EstadoProducto;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProductoPorcionRepository extends JpaRepository<ProductoPorcion, Integer> {
    List<ProductoPorcion> findByProducto_IdProductoAndEstado(Integer idProducto, EstadoProducto estado);
    boolean existsByProducto_IdProductoAndPorciones(Integer idProducto, Integer porciones);
    boolean existsByProducto_IdProductoAndPorcionesAndIdProductoPorcionNot(Integer idProducto, Integer porciones, Integer idProductoPorcion);
}
