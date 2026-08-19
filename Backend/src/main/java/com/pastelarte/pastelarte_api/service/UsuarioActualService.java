package com.pastelarte.pastelarte_api.service;

import com.pastelarte.pastelarte_api.entities.Usuario;
import com.pastelarte.pastelarte_api.repository.UsuarioRepository;
import com.pastelarte.pastelarte_api.security.UsuarioPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UsuarioActualService {
    private final UsuarioRepository usuarioRepository;

    @Transactional(readOnly = true)
    public Usuario obtener() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof UsuarioPrincipal principal)) {
            throw new AuthenticationCredentialsNotFoundException("No hay un usuario autenticado.");
        }
        return usuarioRepository.findById(principal.getIdUsuario())
                .orElseThrow(() -> new AuthenticationCredentialsNotFoundException("El usuario autenticado no existe."));
    }
}
