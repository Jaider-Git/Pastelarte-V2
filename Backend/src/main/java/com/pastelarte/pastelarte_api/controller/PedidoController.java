package com.pastelarte.pastelarte_api.controller;

import com.pastelarte.pastelarte_api.dto.CheckoutRequestDTO;
import com.pastelarte.pastelarte_api.dto.PedidoResponseDTO;
import com.pastelarte.pastelarte_api.service.CheckoutService;
import com.pastelarte.pastelarte_api.service.PedidoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/pedidos")
@RequiredArgsConstructor
public class PedidoController {
    private final CheckoutService checkoutService;
    private final PedidoService pedidoService;

    @PostMapping("/checkout")
    @ResponseStatus(HttpStatus.CREATED)
    public PedidoResponseDTO checkout(@Valid @RequestBody CheckoutRequestDTO request) { return checkoutService.crearPedido(request); }

    @GetMapping("/mis-pedidos")
    public List<PedidoResponseDTO> misPedidos() { return pedidoService.misPedidos(); }

    @GetMapping("/mis-pedidos/ocultos")
    public List<PedidoResponseDTO> misPedidosOcultos() { return pedidoService.misPedidosOcultos(); }

    @PatchMapping("/{id}/ocultar")
    public PedidoResponseDTO ocultar(@PathVariable Integer id) {
        return pedidoService.cambiarVisibilidadPropia(id, true);
    }

    @PatchMapping("/{id}/mostrar")
    public PedidoResponseDTO mostrar(@PathVariable Integer id) {
        return pedidoService.cambiarVisibilidadPropia(id, false);
    }

    @GetMapping("/{id}")
    public PedidoResponseDTO buscar(@PathVariable Integer id, Authentication authentication) {
        boolean admin = authentication.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        return pedidoService.buscarPropioOAdmin(id, admin);
    }
}
