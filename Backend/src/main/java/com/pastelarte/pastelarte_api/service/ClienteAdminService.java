package com.pastelarte.pastelarte_api.service;

import com.pastelarte.pastelarte_api.dto.ClienteAdminResponseDTO;
import com.pastelarte.pastelarte_api.entities.EstadoPedido;
import com.pastelarte.pastelarte_api.entities.Pedido;
import com.pastelarte.pastelarte_api.entities.RolNombre;
import com.pastelarte.pastelarte_api.entities.Usuario;
import com.pastelarte.pastelarte_api.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ClienteAdminService {
    private final UsuarioRepository usuarioRepository;

    @Transactional(readOnly = true)
    public List<ClienteAdminResponseDTO> listar() {
        return usuarioRepository.findByRol_NombreOrderByNombreAsc(RolNombre.CLIENTE).stream()
                .map(this::aResponse)
                .toList();
    }

    private ClienteAdminResponseDTO aResponse(Usuario usuario) {
        List<Pedido> pedidosValidos = usuario.getPedidos().stream()
                .filter(pedido -> pedido.getEstado() != EstadoPedido.CANCELADO)
                .toList();
        BigDecimal totalGastado = pedidosValidos.stream()
                .map(Pedido::getTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new ClienteAdminResponseDTO(usuario.getIdUsuario(), usuario.getNombre(), usuario.getCorreo(),
                usuario.getTelefono(), usuario.getDireccion(), pedidosValidos.size(), totalGastado);
    }
}
