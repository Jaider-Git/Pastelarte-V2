package com.pastelarte.pastelarte_api.service;

import com.pastelarte.pastelarte_api.dto.AuthResponseDTO;
import com.pastelarte.pastelarte_api.dto.LoginRequestDTO;
import com.pastelarte.pastelarte_api.dto.RegistroRequestDTO;
import com.pastelarte.pastelarte_api.dto.UsuarioResponseDTO;
import com.pastelarte.pastelarte_api.entities.Rol;
import com.pastelarte.pastelarte_api.entities.RolNombre;
import com.pastelarte.pastelarte_api.entities.Usuario;
import com.pastelarte.pastelarte_api.exception.CorreoDuplicadoException;
import com.pastelarte.pastelarte_api.exception.CredencialesInvalidasException;
import com.pastelarte.pastelarte_api.repository.RolRepository;
import com.pastelarte.pastelarte_api.repository.UsuarioRepository;
import com.pastelarte.pastelarte_api.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AuthService {
    private final UsuarioRepository usuarioRepository;
    private final RolRepository rolRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @Transactional
    public UsuarioResponseDTO registrar(RegistroRequestDTO request) {
        String correo = normalizarCorreo(request.correo());
        if (usuarioRepository.existsByCorreo(correo)) {
            throw new CorreoDuplicadoException();
        }
        Rol rolCliente = rolRepository.findByNombre(RolNombre.CLIENTE)
                .orElseThrow(() -> new IllegalStateException("El rol CLIENTE no está configurado."));
        Usuario usuario = new Usuario();
        usuario.setNombre(request.nombre());
        usuario.setCorreo(correo);
        usuario.setContrasena(passwordEncoder.encode(request.contrasena()));
        usuario.setDireccion(request.direccion());
        usuario.setTelefono(request.telefono());
        usuario.setRol(rolCliente);
        return aResponse(usuarioRepository.save(usuario));
    }

    @Transactional(readOnly = true)
    public AuthResponseDTO login(LoginRequestDTO request) {
        Usuario usuario = usuarioRepository.findByCorreo(normalizarCorreo(request.correo()))
                .orElseThrow(CredencialesInvalidasException::new);
        if (!passwordEncoder.matches(request.contrasena(), usuario.getContrasena())) {
            throw new CredencialesInvalidasException();
        }
        String token = jwtService.generarToken(usuario);
        return new AuthResponseDTO(token, "Bearer", aResponse(usuario), usuario.getRol().getNombre().name());
    }

    private UsuarioResponseDTO aResponse(Usuario usuario) {
        return new UsuarioResponseDTO(usuario.getIdUsuario(), usuario.getNombre(), usuario.getCorreo(),
                usuario.getDireccion(), usuario.getTelefono(), usuario.getRol().getNombre().name());
    }

    private String normalizarCorreo(String correo) {
        return correo.trim().toLowerCase(Locale.ROOT);
    }
}
