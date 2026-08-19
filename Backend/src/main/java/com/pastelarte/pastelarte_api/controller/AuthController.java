package com.pastelarte.pastelarte_api.controller;

import com.pastelarte.pastelarte_api.dto.AuthResponseDTO;
import com.pastelarte.pastelarte_api.dto.LoginRequestDTO;
import com.pastelarte.pastelarte_api.dto.RegistroRequestDTO;
import com.pastelarte.pastelarte_api.dto.UsuarioResponseDTO;
import com.pastelarte.pastelarte_api.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService authService;

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public UsuarioResponseDTO register(@Valid @RequestBody RegistroRequestDTO request) {
        return authService.registrar(request);
    }

    @PostMapping("/login")
    public AuthResponseDTO login(@Valid @RequestBody LoginRequestDTO request) {
        return authService.login(request);
    }
}
