package com.pastelarte.pastelarte_api.service;

import com.pastelarte.pastelarte_api.dto.UsuarioResponseDTO;
import com.pastelarte.pastelarte_api.dto.UsuarioActualizacionRequestDTO;
import com.pastelarte.pastelarte_api.entities.Usuario;
import com.pastelarte.pastelarte_api.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UsuarioService {
    private final UsuarioRepository usuarioRepository;

    public UsuarioResponseDTO respuestaBasica(Usuario usuario) {
        return new UsuarioResponseDTO(usuario.getIdUsuario(), usuario.getNombre(), usuario.getCorreo(),
                usuario.getDireccion(), usuario.getTelefono(), usuario.getRol().getNombre().name());
    }

    @Transactional
    public UsuarioResponseDTO actualizarPropio(Usuario usuario, UsuarioActualizacionRequestDTO request) {
        usuario.setNombre(request.nombre().trim());
        usuario.setDireccion(request.direccion() == null ? null : request.direccion().trim());
        usuario.setTelefono(request.telefono() == null ? null : request.telefono().trim());
        return respuestaBasica(usuarioRepository.save(usuario));
    }
}
