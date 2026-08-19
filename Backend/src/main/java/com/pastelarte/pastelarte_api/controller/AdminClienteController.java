package com.pastelarte.pastelarte_api.controller;

import com.pastelarte.pastelarte_api.dto.ClienteAdminResponseDTO;
import com.pastelarte.pastelarte_api.service.ClienteAdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/clientes")
@RequiredArgsConstructor
public class AdminClienteController {
    private final ClienteAdminService clienteAdminService;

    @GetMapping
    public List<ClienteAdminResponseDTO> listar() {
        return clienteAdminService.listar();
    }
}
