package com.pastelarte.pastelarte_api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pastelarte.pastelarte_api.entities.*;
import com.pastelarte.pastelarte_api.repository.*;
import com.pastelarte.pastelarte_api.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CheckoutPedidosPagosIntegrationTests {
    @Autowired MockMvc mockMvc; @Autowired ObjectMapper objectMapper; @Autowired JwtService jwtService;
    @Autowired UsuarioRepository usuarioRepository; @Autowired RolRepository rolRepository; @Autowired ProductoRepository productoRepository;
    @Autowired ProductoPorcionRepository porcionRepository; @Autowired PedidoRepository pedidoRepository; @Autowired DetallePedidoRepository detalleRepository;
    @Autowired PagoRepository pagoRepository; @Autowired PasswordEncoder passwordEncoder;

    @BeforeEach void limpiar() {
        pagoRepository.deleteAll(); detalleRepository.deleteAll(); pedidoRepository.deleteAll(); porcionRepository.deleteAll(); productoRepository.deleteAll(); usuarioRepository.deleteAll();
    }

    @Test void checkoutAutenticadoCalculaHistoricosYCreaPago() throws Exception {
        Usuario cliente = usuario("cliente@example.com", RolNombre.CLIENTE); Usuario admin = usuario("admin@example.com", RolNombre.ADMIN); Producto producto = producto(EstadoProducto.ACTIVO); ProductoPorcion porcion = porcion(producto, 12, 10000, EstadoProducto.ACTIVO);
        String body = mockMvc.perform(post("/api/pedidos/checkout").header("Authorization", bearer(cliente)).contentType(MediaType.APPLICATION_JSON)
                        .content(json(checkout("NEQUI", producto, porcion, 2, "PREMIUM", Map.of("precioUnitario", 1, "subtotal", 1, "total", 1, "costoExtra", 1)))))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.idUsuario").value(cliente.getIdUsuario()))
                .andExpect(jsonPath("$.correoUsuario").value("cliente@example.com"))
                .andExpect(jsonPath("$.estado").value("PENDIENTE")).andExpect(jsonPath("$.total").value(130000))
                .andExpect(jsonPath("$.nombreReceptor").value("Ana Receptora"))
                .andExpect(jsonPath("$.telefonoEntrega").value("3001234567"))
                .andExpect(jsonPath("$.direccionEntrega").value("Calle 10 # 20-30"))
                .andExpect(jsonPath("$.ciudadEntrega").value("Cali"))
                .andExpect(jsonPath("$.barrioEntrega").value("San Fernando"))
                .andExpect(jsonPath("$.observacionesEntrega").value("Tocar el timbre"))
                .andExpect(jsonPath("$.detalles[0].precioUnitario").value(65000))
                .andExpect(jsonPath("$.detalles[0].tamano").value("12 porciones"))
                .andExpect(jsonPath("$.detalles[0].sabor").value("Vainilla"))
                .andExpect(jsonPath("$.detalles[0].tipoDecoracion").value("PREMIUM"))
                .andExpect(jsonPath("$.detalles[0].mensaje").value("Hola"))
                .andExpect(jsonPath("$.detalles[0].descripcion").value("Flores rosadas"))
                .andExpect(jsonPath("$.detalles[0].imagen").value("personalizaciones/referencia.png"))
                .andExpect(jsonPath("$.pago.estado").value("PENDIENTE"))
                .andReturn().getResponse().getContentAsString();
        JsonNode result = objectMapper.readTree(body);
        assertThat(pagoRepository.findById(result.get("pago").get("idPago").asInt())).isPresent();
        Pedido persistido = pedidoRepository.findById(result.get("idPedido").asInt()).orElseThrow();
        assertThat(persistido.getNombreReceptor()).isEqualTo("Ana Receptora");
        assertThat(persistido.getDireccionEntrega()).isEqualTo("Calle 10 # 20-30");
        mockMvc.perform(get("/api/pedidos/{id}", result.get("idPedido").asInt()).header("Authorization", bearer(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombreReceptor").value("Ana Receptora"))
                .andExpect(jsonPath("$.detalles[0].sabor").value("Vainilla"))
                .andExpect(jsonPath("$.detalles[0].imagen").value("personalizaciones/referencia.png"));
    }

    @Test void datosEntregaObligatoriosSeValidanYNoCambianConElPerfil() throws Exception {
        Usuario cliente = usuario("historico@example.com", RolNombre.CLIENTE);
        Usuario admin = usuario("admin-historico@example.com", RolNombre.ADMIN);
        Producto producto = producto(EstadoProducto.ACTIVO);
        for (String campo : List.of("nombreReceptor", "telefonoEntrega", "direccionEntrega", "ciudadEntrega")) {
            Map<String, Object> incompleto = new java.util.HashMap<>(checkout("EFECTIVO", producto, null, 1, null, Map.of()));
            incompleto.remove(campo);
            mockMvc.perform(post("/api/pedidos/checkout").header("Authorization", bearer(cliente))
                            .contentType(MediaType.APPLICATION_JSON).content(json(incompleto)))
                    .andExpect(status().isBadRequest());
        }

        JsonNode creado = crearCheckout(cliente, producto, null, "EFECTIVO");
        int idPedido = creado.get("idPedido").asInt();
        cliente.setNombre("Nombre cambiado");
        cliente.setTelefono("3119999999");
        cliente.setDireccion("Dirección nueva del perfil");
        usuarioRepository.save(cliente);

        mockMvc.perform(get("/api/pedidos/{id}", idPedido).header("Authorization", bearer(cliente)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombreReceptor").value("Ana Receptora"))
                .andExpect(jsonPath("$.telefonoEntrega").value("3001234567"))
                .andExpect(jsonPath("$.direccionEntrega").value("Calle 10 # 20-30"));
        mockMvc.perform(get("/api/pedidos/mis-pedidos").header("Authorization", bearer(cliente)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].direccionEntrega").value("Calle 10 # 20-30"));
        mockMvc.perform(get("/api/admin/pedidos").header("Authorization", bearer(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].nombreReceptor").value("Ana Receptora"))
                .andExpect(jsonPath("$[0].ciudadEntrega").value("Cali"));
    }

    @Test void checkoutSinTokenInactivoYPorcionIncompatibleSeRechazan() throws Exception {
        Producto activo = producto(EstadoProducto.ACTIVO); Producto inactivo = producto(EstadoProducto.INACTIVO); Producto otro = producto(EstadoProducto.ACTIVO); ProductoPorcion porcionOtro = porcion(otro, 8, 0, EstadoProducto.ACTIVO); Usuario cliente = usuario("cliente@example.com", RolNombre.CLIENTE);
        mockMvc.perform(post("/api/pedidos/checkout").contentType(MediaType.APPLICATION_JSON).content(json(checkout("EFECTIVO", activo, null, 1, null, Map.of())))).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/pedidos/checkout").header("Authorization", bearer(cliente)).contentType(MediaType.APPLICATION_JSON).content(json(checkout("EFECTIVO", inactivo, null, 1, null, Map.of())))).andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/pedidos/checkout").header("Authorization", bearer(cliente)).contentType(MediaType.APPLICATION_JSON).content(json(checkout("EFECTIVO", activo, porcionOtro, 1, null, Map.of())))).andExpect(status().isBadRequest());
    }

    @Test void pedidoSoloEsVisibleParaPropietarioOAdmin() throws Exception {
        Usuario propietario = usuario("uno@example.com", RolNombre.CLIENTE); Usuario ajeno = usuario("dos@example.com", RolNombre.CLIENTE); Usuario admin = usuario("admin@example.com", RolNombre.ADMIN); Producto producto = producto(EstadoProducto.ACTIVO);
        int idPedido = crearCheckout(propietario, producto, null, "EFECTIVO").get("idPedido").asInt();
        mockMvc.perform(get("/api/pedidos/{id}", idPedido).header("Authorization", bearer(ajeno))).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/pedidos/{id}", idPedido).header("Authorization", bearer(admin))).andExpect(status().isOk());
        mockMvc.perform(get("/api/pedidos/mis-pedidos").header("Authorization", bearer(propietario))).andExpect(status().isOk()).andExpect(jsonPath("$[0].idPedido").value(idPedido));
    }

    @Test void clienteOcultaYRestauraSoloPedidosPropiosSinAfectarAdministracion() throws Exception {
        Usuario propietario = usuario("ocultar@example.com", RolNombre.CLIENTE);
        Usuario ajeno = usuario("ajeno-ocultar@example.com", RolNombre.CLIENTE);
        Usuario admin = usuario("admin-ocultar@example.com", RolNombre.ADMIN);
        Producto producto = producto(EstadoProducto.ACTIVO);
        int idOculto = crearCheckout(propietario, producto, null, "EFECTIVO").get("idPedido").asInt();
        int idVisible = crearCheckout(propietario, producto, null, "EFECTIVO").get("idPedido").asInt();

        mockMvc.perform(patch("/api/pedidos/{id}/ocultar", idOculto).header("Authorization", bearer(ajeno)))
                .andExpect(status().isNotFound());
        mockMvc.perform(patch("/api/pedidos/{id}/ocultar", idOculto).header("Authorization", bearer(admin)))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/pedidos/{id}/ocultar", idOculto).header("Authorization", bearer(propietario)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ocultoCliente").value(true));

        mockMvc.perform(get("/api/pedidos/mis-pedidos").header("Authorization", bearer(propietario)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].idPedido", org.hamcrest.Matchers.hasItem(idVisible)))
                .andExpect(jsonPath("$[*].idPedido", org.hamcrest.Matchers.not(org.hamcrest.Matchers.hasItem(idOculto))));
        mockMvc.perform(get("/api/pedidos/mis-pedidos/ocultos").header("Authorization", bearer(propietario)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].idPedido", org.hamcrest.Matchers.hasItem(idOculto)));
        mockMvc.perform(get("/api/admin/pedidos").header("Authorization", bearer(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].idPedido", org.hamcrest.Matchers.hasItem(idOculto)));

        mockMvc.perform(patch("/api/pedidos/{id}/mostrar", idOculto).header("Authorization", bearer(propietario)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ocultoCliente").value(false));
        mockMvc.perform(get("/api/pedidos/mis-pedidos").header("Authorization", bearer(propietario)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].idPedido", org.hamcrest.Matchers.hasItem(idOculto)));
        mockMvc.perform(get("/api/pedidos/mis-pedidos/ocultos").header("Authorization", bearer(propietario)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", org.hamcrest.Matchers.hasSize(0)));
    }

    @Test void numeracionVisibleEsIndependientePorClienteYPermaneceEstable() throws Exception {
        Usuario clienteA = usuario("numero-a@example.com", RolNombre.CLIENTE);
        Usuario clienteB = usuario("numero-b@example.com", RolNombre.CLIENTE);
        Usuario admin = usuario("numero-admin@example.com", RolNombre.ADMIN);
        Producto producto = producto(EstadoProducto.ACTIVO);

        JsonNode pedidoA1 = crearCheckout(clienteA, producto, null, "EFECTIVO");
        JsonNode pedidoB1 = crearCheckout(clienteB, producto, null, "EFECTIVO");
        JsonNode pedidoA2 = crearCheckout(clienteA, producto, null, "EFECTIVO");
        int idA1 = pedidoA1.get("idPedido").asInt();
        int idB1 = pedidoB1.get("idPedido").asInt();
        int idA2 = pedidoA2.get("idPedido").asInt();

        assertThat(pedidoA1.get("numeroPedidoCliente").asInt()).isEqualTo(1);
        assertThat(pedidoA2.get("numeroPedidoCliente").asInt()).isEqualTo(2);
        assertThat(pedidoB1.get("numeroPedidoCliente").asInt()).isEqualTo(1);
        assertThat(idB1).isNotEqualTo(pedidoB1.get("numeroPedidoCliente").asInt());

        mockMvc.perform(patch("/api/pedidos/{id}/ocultar", idA1).header("Authorization", bearer(clienteA)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.numeroPedidoCliente").value(1));
        mockMvc.perform(get("/api/pedidos/mis-pedidos").header("Authorization", bearer(clienteA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].idPedido").value(idA2))
                .andExpect(jsonPath("$[0].numeroPedidoCliente").value(2));
        mockMvc.perform(get("/api/pedidos/mis-pedidos/ocultos").header("Authorization", bearer(clienteA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].idPedido").value(idA1))
                .andExpect(jsonPath("$[0].numeroPedidoCliente").value(1));

        mockMvc.perform(patch("/api/pedidos/{id}/mostrar", idA1).header("Authorization", bearer(clienteA)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.numeroPedidoCliente").value(1));
        mockMvc.perform(get("/api/pedidos/{id}", idA2).header("Authorization", bearer(clienteA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.idPedido").value(idA2))
                .andExpect(jsonPath("$.numeroPedidoCliente").value(2));
        mockMvc.perform(get("/api/admin/pedidos").header("Authorization", bearer(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.idPedido == " + idA2 + ")].numeroPedidoCliente",
                        org.hamcrest.Matchers.contains(2)));
    }

    @Test void aprobarYRechazarNequiActualizanEstadosCorrectamente() throws Exception {
        Usuario cliente = usuario("cliente@example.com", RolNombre.CLIENTE); Usuario admin = usuario("admin@example.com", RolNombre.ADMIN); Producto producto = producto(EstadoProducto.ACTIVO);
        JsonNode creado = crearCheckout(cliente, producto, null, "NEQUI"); int pagoId = creado.get("pago").get("idPago").asInt(); int pedidoId = creado.get("idPedido").asInt();
        mockMvc.perform(post("/api/admin/pagos/{id}/aprobar", pagoId).header("Authorization", bearer(admin))).andExpect(status().isOk()).andExpect(jsonPath("$.estado").value("PAGADO"));
        mockMvc.perform(get("/api/pedidos/{id}", pedidoId).header("Authorization", bearer(cliente))).andExpect(jsonPath("$.estado").value("CONFIRMADO"));
        JsonNode segundo = crearCheckout(cliente, producto, null, "NEQUI"); int segundoPago = segundo.get("pago").get("idPago").asInt(); int segundoPedido = segundo.get("idPedido").asInt();
        mockMvc.perform(post("/api/admin/pagos/{id}/rechazar", segundoPago).header("Authorization", bearer(admin))).andExpect(status().isOk()).andExpect(jsonPath("$.estado").value("RECHAZADO"));
        mockMvc.perform(get("/api/pedidos/{id}", segundoPedido).header("Authorization", bearer(cliente))).andExpect(jsonPath("$.estado").value("PENDIENTE"));
    }

    @Test void transicionesInvalidasYComprobanteSeguroSeControlan() throws Exception {
        Usuario cliente = usuario("cliente@example.com", RolNombre.CLIENTE); Usuario admin = usuario("admin@example.com", RolNombre.ADMIN); Producto producto = producto(EstadoProducto.ACTIVO); JsonNode creado = crearCheckout(cliente, producto, null, "NEQUI"); int pedidoId = creado.get("idPedido").asInt(); int pagoId = creado.get("pago").get("idPago").asInt();
        mockMvc.perform(patch("/api/admin/pedidos/{id}/estado", pedidoId).header("Authorization", bearer(admin)).contentType(MediaType.APPLICATION_JSON).content("{\"estado\":\"ENTREGADO\"}")).andExpect(status().isBadRequest());
        MockMultipartFile archivo = new MockMultipartFile("archivo", "../../fraude.png", "image/png", new byte[]{1,2,3});
        mockMvc.perform(multipart("/api/pagos/{id}/comprobante", pagoId).file(archivo).header("Authorization", bearer(cliente))).andExpect(status().isOk()).andExpect(jsonPath("$.comprobante").value(org.hamcrest.Matchers.matchesPattern("comprobantes/[0-9a-f-]+\\.png")));
        assertThat(pagoRepository.findById(pagoId).orElseThrow().getComprobante()).doesNotContain("data:").doesNotContain("fraude");
        mockMvc.perform(get("/api/admin/pagos/{id}/comprobante", pagoId).header("Authorization", bearer(admin)))
                .andExpect(status().isOk()).andExpect(content().bytes(new byte[]{1,2,3}));
        mockMvc.perform(get("/api/admin/pagos/{id}/comprobante", pagoId).header("Authorization", bearer(cliente)))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/pagos/{id}/comprobante", pagoId))
                .andExpect(status().isUnauthorized());
    }

    @Test void imagenPersonalizacionSoloPuedeConsultarsePorAdminDesdeSuPedido() throws Exception {
        Usuario cliente = usuario("cliente-imagen@example.com", RolNombre.CLIENTE);
        Usuario admin = usuario("admin-imagen@example.com", RolNombre.ADMIN);
        Producto producto = producto(EstadoProducto.ACTIVO);
        MockMultipartFile imagen = new MockMultipartFile("archivo", "referencia.webp", "image/webp", new byte[]{8, 7, 6});
        String subida = mockMvc.perform(multipart("/api/personalizaciones/imagen-referencia").file(imagen)
                        .header("Authorization", bearer(cliente)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String ruta = objectMapper.readTree(subida).get("ruta").asText();

        Map<String, Object> personalizacion = Map.of(
                "tamano", "12 porciones", "sabor", "Vainilla", "tipoDecoracion", "BASICA",
                "mensaje", "Hola", "descripcion", "Flores", "imagen", ruta);
        Map<String, Object> detalle = Map.of(
                "idProducto", producto.getIdProducto(), "cantidad", 1, "personalizacion", personalizacion);
        Map<String, Object> solicitud = new java.util.HashMap<>(datosEntregaBase());
        solicitud.put("metodoPagoCodigo", "EFECTIVO");
        solicitud.put("detalles", List.of(detalle));
        String cuerpoPedido = mockMvc.perform(post("/api/pedidos/checkout")
                        .header("Authorization", bearer(cliente)).contentType(MediaType.APPLICATION_JSON)
                        .content(json(solicitud)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        JsonNode pedido = objectMapper.readTree(cuerpoPedido);
        int idPedido = pedido.get("idPedido").asInt();
        int idDetalle = pedido.get("detalles").get(0).get("idDetalle").asInt();

        mockMvc.perform(get("/api/admin/pedidos/{idPedido}/detalles/{idDetalle}/imagen-referencia", idPedido, idDetalle)
                        .header("Authorization", bearer(admin)))
                .andExpect(status().isOk()).andExpect(content().bytes(new byte[]{8, 7, 6}));
        mockMvc.perform(get("/api/admin/pedidos/{idPedido}/detalles/{idDetalle}/imagen-referencia", idPedido, idDetalle)
                        .header("Authorization", bearer(cliente)))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/pedidos/{idPedido}/detalles/{idDetalle}/imagen-referencia", idPedido, idDetalle))
                .andExpect(status().isUnauthorized());
    }

    private JsonNode crearCheckout(Usuario usuario, Producto producto, ProductoPorcion porcion, String metodo) throws Exception {
        String body = mockMvc.perform(post("/api/pedidos/checkout").header("Authorization", bearer(usuario)).contentType(MediaType.APPLICATION_JSON).content(json(checkout(metodo, producto, porcion, 1, null, Map.of())))).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(); return objectMapper.readTree(body);
    }
    private Map<String,Object> checkout(String metodo, Producto producto, ProductoPorcion porcion, int cantidad, String decoracion, Map<String,Object> extra) {
        Map<String,Object> detalle = new java.util.HashMap<>(); detalle.put("idProducto", producto.getIdProducto()); detalle.put("cantidad", cantidad); if(porcion != null) detalle.put("idProductoPorcion", porcion.getIdProductoPorcion()); if(decoracion != null) detalle.put("personalizacion", Map.of("tamano", "12 porciones", "sabor", "Vainilla", "tipoDecoracion", decoracion, "mensaje", "Hola", "descripcion", "Flores rosadas", "imagen", "personalizaciones/referencia.png")); detalle.putAll(extra);
        Map<String,Object> solicitud = new java.util.HashMap<>(datosEntregaBase()); solicitud.put("metodoPagoCodigo", metodo); solicitud.put("referencia", "ref"); solicitud.put("detalles", List.of(detalle)); return solicitud;
    }
    private Map<String,Object> datosEntregaBase() { return Map.of("nombreReceptor", "Ana Receptora", "telefonoEntrega", "3001234567", "direccionEntrega", "Calle 10 # 20-30", "ciudadEntrega", "Cali", "barrioEntrega", "San Fernando", "observacionesEntrega", "Tocar el timbre"); }
    private Producto producto(EstadoProducto estado) { Producto p=new Producto(); p.setNombre("Producto "+System.nanoTime());p.setDescripcion("x");p.setCategoria("pasteles");p.setPrecioBase(BigDecimal.valueOf(40000));p.setEstado(estado);return productoRepository.save(p); }
    private ProductoPorcion porcion(Producto p,int n,int adicional,EstadoProducto estado){ProductoPorcion x=new ProductoPorcion();x.setProducto(p);x.setPorciones(n);x.setPrecioAdicional(BigDecimal.valueOf(adicional));x.setEstado(estado);return porcionRepository.save(x);}
    private Usuario usuario(String correo,RolNombre nombre){Rol r=rolRepository.findByNombre(nombre).orElseThrow();Usuario u=new Usuario();u.setNombre(correo);u.setCorreo(correo);u.setContrasena(passwordEncoder.encode("ClaveSegura123"));u.setRol(r);return usuarioRepository.save(u);}
    private String bearer(Usuario u){return "Bearer "+jwtService.generarToken(u);} private String json(Object o)throws Exception{return objectMapper.writeValueAsString(o);}
}
