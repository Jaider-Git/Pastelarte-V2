package com.pastelarte.pastelarte_api;

import com.pastelarte.pastelarte_api.entities.DetallePedido;
import com.pastelarte.pastelarte_api.entities.EstadoPago;
import com.pastelarte.pastelarte_api.entities.EstadoPedido;
import com.pastelarte.pastelarte_api.entities.EstadoProducto;
import com.pastelarte.pastelarte_api.entities.MensajeContacto;
import com.pastelarte.pastelarte_api.entities.MetodoPago;
import com.pastelarte.pastelarte_api.entities.Pago;
import com.pastelarte.pastelarte_api.entities.Pedido;
import com.pastelarte.pastelarte_api.entities.Producto;
import com.pastelarte.pastelarte_api.entities.Rol;
import com.pastelarte.pastelarte_api.entities.RolNombre;
import com.pastelarte.pastelarte_api.entities.Usuario;
import com.pastelarte.pastelarte_api.repository.DetallePedidoRepository;
import com.pastelarte.pastelarte_api.repository.MensajeContactoRepository;
import com.pastelarte.pastelarte_api.repository.MetodoPagoRepository;
import com.pastelarte.pastelarte_api.repository.PagoRepository;
import com.pastelarte.pastelarte_api.repository.PedidoRepository;
import com.pastelarte.pastelarte_api.repository.ProductoPorcionRepository;
import com.pastelarte.pastelarte_api.repository.ProductoRepository;
import com.pastelarte.pastelarte_api.repository.RolRepository;
import com.pastelarte.pastelarte_api.repository.UsuarioRepository;
import com.pastelarte.pastelarte_api.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.YearMonth;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AdminAnaliticaMensajesIntegrationTests {
    @Autowired MockMvc mockMvc;
    @Autowired JwtService jwtService;
    @Autowired PasswordEncoder passwordEncoder;
    @Autowired RolRepository rolRepository;
    @Autowired UsuarioRepository usuarioRepository;
    @Autowired ProductoRepository productoRepository;
    @Autowired ProductoPorcionRepository productoPorcionRepository;
    @Autowired PedidoRepository pedidoRepository;
    @Autowired DetallePedidoRepository detallePedidoRepository;
    @Autowired PagoRepository pagoRepository;
    @Autowired MetodoPagoRepository metodoPagoRepository;
    @Autowired MensajeContactoRepository mensajeContactoRepository;

    @BeforeEach
    void limpiar() {
        mensajeContactoRepository.deleteAll();
        pagoRepository.deleteAll();
        detallePedidoRepository.deleteAll();
        pedidoRepository.deleteAll();
        productoPorcionRepository.deleteAll();
        productoRepository.deleteAll();
        usuarioRepository.deleteAll();
    }

    @Test
    void analiticaCalculaIngresosTopVentasYPendientesSinCancelados() throws Exception {
        Usuario admin = usuario("analitica-admin@example.com", RolNombre.ADMIN);
        Usuario cliente = usuario("analitica-cliente@example.com", RolNombre.CLIENTE);
        Producto pastel = producto("Pastel de fresa");
        Producto postre = producto("Postre de chocolate");
        LocalDateTime fechaMes = YearMonth.now().atDay(5).atTime(10, 0);
        LocalDateTime fechaAnterior = YearMonth.now().minusMonths(1).atDay(5).atTime(10, 0);

        pedido(cliente, pastel, 2, 100_000, fechaMes, EstadoPedido.CONFIRMADO, EstadoPago.PAGADO);
        pedido(cliente, pastel, 3, 150_000, fechaMes, EstadoPedido.PENDIENTE, EstadoPago.PENDIENTE);
        pedido(cliente, postre, 6, 200_000, fechaMes, EstadoPedido.ENTREGADO, EstadoPago.PAGADO);
        pedido(cliente, pastel, 100, 999_000, fechaMes, EstadoPedido.CANCELADO, EstadoPago.PAGADO);
        pedido(cliente, postre, 1, 50_000, fechaAnterior, EstadoPedido.ENTREGADO, EstadoPago.PAGADO);

        mockMvc.perform(get("/api/admin/analitica").header("Authorization", bearer(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ingresosTotales").value(350000))
                .andExpect(jsonPath("$.ingresosMesActual").value(300000))
                .andExpect(jsonPath("$.idProductoMasVendidoMes").value(postre.getIdProducto()))
                .andExpect(jsonPath("$.productoMasVendidoMes").value("Postre de chocolate"))
                .andExpect(jsonPath("$.cantidadProductoMasVendidoMes").value(6))
                .andExpect(jsonPath("$.totalPedidosMes").value(3))
                .andExpect(jsonPath("$.pagosPendientes").value(1))
                .andExpect(jsonPath("$.pedidosEntregadosMes").value(1))
                .andExpect(jsonPath("$.pedidosConProductoMasVendidoMes").value(1));

        mockMvc.perform(get("/api/admin/analitica").header("Authorization", bearer(cliente)))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/analitica"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void mensajesSeListanPorFechaYClienteNoPuedeConsultarlos() throws Exception {
        Usuario admin = usuario("mensajes-admin@example.com", RolNombre.ADMIN);
        Usuario cliente = usuario("mensajes-cliente@example.com", RolNombre.CLIENTE);
        mensaje("Ana", "ana@example.com", "Primer mensaje", LocalDateTime.now().minusHours(2));
        MensajeContacto reciente = mensaje("Luis", "luis@example.com", "Mensaje reciente", LocalDateTime.now());

        mockMvc.perform(get("/api/admin/mensajes").header("Authorization", bearer(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].idMensaje").value(reciente.getIdMensaje()))
                .andExpect(jsonPath("$[0].nombre").value("Luis"))
                .andExpect(jsonPath("$[0].correo").value("luis@example.com"))
                .andExpect(jsonPath("$[0].mensaje").value("Mensaje reciente"))
                .andExpect(jsonPath("$[0].leido").value(false));

        mockMvc.perform(patch("/api/admin/mensajes/{id}/leido", reciente.getIdMensaje())
                        .header("Authorization", bearer(admin))
                        .contentType("application/json").content("{\"leido\":true}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.leido").value(true));
        mockMvc.perform(get("/api/admin/mensajes").header("Authorization", bearer(cliente)))
                .andExpect(status().isForbidden());
    }

    @Test
    void clientesListaSoloRolClienteConTotalesHistoricosSinCancelados() throws Exception {
        Usuario admin = usuario("clientes-admin@example.com", RolNombre.ADMIN);
        usuario("otro-admin@example.com", RolNombre.ADMIN);
        Usuario cliente = usuario("cliente-comercial@example.com", RolNombre.CLIENTE);
        String tokenAdmin = bearer(admin);
        String tokenCliente = bearer(cliente);
        cliente.setNombre("Ana Comercial");
        cliente.setTelefono("3001234567");
        cliente.setDireccion("Calle 10 # 20-30");
        cliente = usuarioRepository.save(cliente);
        Producto producto = producto("Pastel comercial");
        LocalDateTime fecha = LocalDateTime.now();
        pedido(cliente, producto, 1, 100_000, fecha, EstadoPedido.CONFIRMADO, EstadoPago.PAGADO);
        pedido(cliente, producto, 1, 200_000, fecha, EstadoPedido.PENDIENTE, EstadoPago.PENDIENTE);
        pedido(cliente, producto, 1, 900_000, fecha, EstadoPedido.CANCELADO, EstadoPago.PAGADO);
        mockMvc.perform(get("/api/admin/clientes").header("Authorization", tokenAdmin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].idUsuario").value(cliente.getIdUsuario()))
                .andExpect(jsonPath("$[0].nombre").value("Ana Comercial"))
                .andExpect(jsonPath("$[0].correo").value("cliente-comercial@example.com"))
                .andExpect(jsonPath("$[0].telefono").value("3001234567"))
                .andExpect(jsonPath("$[0].direccion").value("Calle 10 # 20-30"))
                .andExpect(jsonPath("$[0].cantidadPedidos").value(2))
                .andExpect(jsonPath("$[0].totalHistoricoGastado").value(300000))
                .andExpect(jsonPath("$[0].contrasena").doesNotExist())
                .andExpect(jsonPath("$[0].rol").doesNotExist());

        mockMvc.perform(get("/api/admin/clientes").header("Authorization", tokenCliente))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/clientes"))
                .andExpect(status().isUnauthorized());
    }

    private Pedido pedido(Usuario usuario, Producto producto, int cantidad, int total,
                          LocalDateTime fecha, EstadoPedido estadoPedido, EstadoPago estadoPago) {
        Pedido pedido = new Pedido();
        pedido.setUsuario(usuario);
        pedido.setFecha(fecha);
        pedido.setEstado(estadoPedido);
        pedido.setTotal(BigDecimal.valueOf(total));
        pedido.setNombreReceptor(usuario.getNombre());
        pedido.setTelefonoEntrega(usuario.getTelefono() == null ? "No registrado" : usuario.getTelefono());
        pedido.setDireccionEntrega(usuario.getDireccion() == null ? "No registrada" : usuario.getDireccion());
        pedido.setCiudadEntrega("Cali");
        pedido = pedidoRepository.save(pedido);

        DetallePedido detalle = new DetallePedido();
        detalle.setPedido(pedido);
        detalle.setProducto(producto);
        detalle.setCantidad(cantidad);
        detalle.setPrecioUnitario(BigDecimal.valueOf(total));
        detalle.setSubtotal(BigDecimal.valueOf(total));
        detallePedidoRepository.save(detalle);

        MetodoPago metodo = metodoPagoRepository.findByCodigoAndActivoTrue("EFECTIVO").orElseThrow();
        Pago pago = new Pago();
        pago.setPedido(pedido);
        pago.setMetodoPago(metodo);
        pago.setEstado(estadoPago);
        pago.setFecha(fecha);
        pagoRepository.save(pago);
        return pedido;
    }

    private Producto producto(String nombre) {
        Producto producto = new Producto();
        producto.setNombre(nombre);
        producto.setDescripcion("Producto de prueba");
        producto.setCategoria("pastel");
        producto.setPrecioBase(BigDecimal.valueOf(40_000));
        producto.setEstado(EstadoProducto.ACTIVO);
        return productoRepository.save(producto);
    }

    private MensajeContacto mensaje(String nombre, String correo, String texto, LocalDateTime fecha) {
        MensajeContacto mensaje = new MensajeContacto();
        mensaje.setNombre(nombre);
        mensaje.setCorreo(correo);
        mensaje.setTelefono("3000000000");
        mensaje.setMensaje(texto);
        mensaje.setFecha(fecha);
        mensaje.setLeido(false);
        return mensajeContactoRepository.save(mensaje);
    }

    private Usuario usuario(String correo, RolNombre rolNombre) {
        Rol rol = rolRepository.findByNombre(rolNombre).orElseThrow();
        Usuario usuario = new Usuario();
        usuario.setNombre(correo);
        usuario.setCorreo(correo);
        usuario.setContrasena(passwordEncoder.encode("ClaveSegura123"));
        usuario.setRol(rol);
        return usuarioRepository.save(usuario);
    }

    private String bearer(Usuario usuario) {
        return "Bearer " + jwtService.generarToken(usuario);
    }
}
