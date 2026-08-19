package com.pastelarte.pastelarte_api.service;

import com.pastelarte.pastelarte_api.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AdministracionService {
    private final UsuarioRepository usuarioRepository;
}
