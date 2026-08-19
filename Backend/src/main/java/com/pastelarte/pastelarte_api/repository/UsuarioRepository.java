package com.pastelarte.pastelarte_api.repository;

import com.pastelarte.pastelarte_api.entities.Usuario;
import com.pastelarte.pastelarte_api.entities.RolNombre;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Integer> {
    Optional<Usuario> findByCorreo(String correo);
    boolean existsByCorreo(String correo);

    @EntityGraph(attributePaths = "pedidos")
    List<Usuario> findByRol_NombreOrderByNombreAsc(RolNombre nombre);
}
