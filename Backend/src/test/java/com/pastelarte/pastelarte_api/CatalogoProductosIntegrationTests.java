package com.pastelarte.pastelarte_api;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pastelarte.pastelarte_api.entities.DetallePedido;
import com.pastelarte.pastelarte_api.entities.EstadoPedido;
import com.pastelarte.pastelarte_api.entities.EstadoProducto;
import com.pastelarte.pastelarte_api.entities.Pedido;
import com.pastelarte.pastelarte_api.entities.Producto;
import com.pastelarte.pastelarte_api.entities.Rol;
import com.pastelarte.pastelarte_api.entities.RolNombre;
import com.pastelarte.pastelarte_api.entities.Usuario;
import com.pastelarte.pastelarte_api.repository.DetallePedidoRepository;
import com.pastelarte.pastelarte_api.repository.PedidoRepository;
import com.pastelarte.pastelarte_api.repository.PagoRepository;
import com.pastelarte.pastelarte_api.repository.ProductoRepository;
import com.pastelarte.pastelarte_api.repository.RolRepository;
import com.pastelarte.pastelarte_api.repository.UsuarioRepository;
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
import java.time.LocalDateTime;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CatalogoProductosIntegrationTests {
    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private ProductoRepository productoRepository;
    @Autowired private DetallePedidoRepository detallePedidoRepository;
    @Autowired private PedidoRepository pedidoRepository;
    @Autowired private PagoRepository pagoRepository;
    @Autowired private UsuarioRepository usuarioRepository;
    @Autowired private RolRepository rolRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JwtService jwtService;

    @BeforeEach
    void limpiarDatos() {
        pagoRepository.deleteAll();
        detallePedidoRepository.deleteAll();
        pedidoRepository.deleteAll();
        productoRepository.deleteAll();
        usuarioRepository.deleteAll();
    }

    @Test
    void catalogoPublicoSoloMuestraProductosActivos() throws Exception {
        Producto activo = crearProducto("Pastel activo", EstadoProducto.ACTIVO);
        crearProducto("Pastel inactivo", EstadoProducto.INACTIVO);

        mockMvc.perform(get("/api/productos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].idProducto").value(activo.getIdProducto()))
                .andExpect(jsonPath("$[0].estado").value("ACTIVO"));
    }

    @Test
    void consultaProductoExistenteYNoExistente() throws Exception {
        Producto producto = crearProducto("Torta fresa", EstadoProducto.ACTIVO);

        mockMvc.perform(get("/api/productos/{id}", producto.getIdProducto()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Torta fresa"));
        mockMvc.perform(get("/api/productos/999999"))
                .andExpect(status().isNotFound());
    }

    @Test
    void clienteNoPuedeCrearProductoYAdminSiPuede() throws Exception {
        Usuario cliente = crearUsuario("cliente@example.com", RolNombre.CLIENTE);
        Map<String, Object> request = productoRequest("Nuevo pastel", 40000);

        mockMvc.perform(post("/api/admin/productos").header("Authorization", bearer(cliente))
                        .contentType(MediaType.APPLICATION_JSON).content(json(request)))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/productos")
                        .contentType(MediaType.APPLICATION_JSON).content(json(request)))
                .andExpect(status().isUnauthorized());

        Usuario admin = crearUsuario("admin@example.com", RolNombre.ADMIN);
        mockMvc.perform(post("/api/admin/productos").header("Authorization", bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON).content(json(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.estado").value("ACTIVO"));
    }

    @Test
    void imagenProductoSoloSeCargaPorAdminYSeConsultaPublicamente() throws Exception {
        Usuario cliente = crearUsuario("cliente-imagen@example.com", RolNombre.CLIENTE);
        Usuario admin = crearUsuario("admin-imagen@example.com", RolNombre.ADMIN);
        MockMultipartFile imagen = new MockMultipartFile(
                "archivo", "../../torta.png", "image/png", new byte[]{1, 2, 3, 4});

        mockMvc.perform(multipart("/api/admin/productos/imagen").file(imagen)
                        .header("Authorization", bearer(cliente)))
                .andExpect(status().isForbidden());

        String cuerpo = mockMvc.perform(multipart("/api/admin/productos/imagen").file(imagen)
                        .header("Authorization", bearer(admin)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.ruta").value(org.hamcrest.Matchers.matchesPattern("productos/[0-9a-f-]+\\.png")))
                .andReturn().getResponse().getContentAsString();
        String ruta = objectMapper.readTree(cuerpo).get("ruta").asText();
        String nombre = ruta.substring("productos/".length());

        mockMvc.perform(get("/api/productos/imagenes/{nombre}", nombre))
                .andExpect(status().isOk())
                .andExpect(content().bytes(new byte[]{1, 2, 3, 4}));
    }

    @Test
    void adminActualizaYCambiaEstadoProducto() throws Exception {
        Usuario admin = crearUsuario("admin@example.com", RolNombre.ADMIN);
        Producto producto = crearProducto("Nombre anterior", EstadoProducto.ACTIVO);

        mockMvc.perform(put("/api/admin/productos/{id}", producto.getIdProducto()).header("Authorization", bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON).content(json(productoRequest("Nombre nuevo", 55000))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.nombre").value("Nombre nuevo"));
        mockMvc.perform(patch("/api/admin/productos/{id}/estado", producto.getIdProducto()).header("Authorization", bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("estado", "INACTIVO"))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.estado").value("INACTIVO"));
        mockMvc.perform(get("/api/productos/{id}", producto.getIdProducto()))
                .andExpect(status().isNotFound());
    }

    @Test
    void adminGestionaPorcionesYSeCalculaPrecioFinal() throws Exception {
        Usuario admin = crearUsuario("admin@example.com", RolNombre.ADMIN);
        Producto producto = crearProducto("Torta", EstadoProducto.ACTIVO);

        mockMvc.perform(post("/api/admin/productos/{id}/porciones", producto.getIdProducto()).header("Authorization", bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("porciones", 12, "precioAdicional", 10000, "estado", "ACTIVO"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.porciones").value(12))
                .andExpect(jsonPath("$.precioFinal").value(50000));

        mockMvc.perform(get("/api/productos/{id}", producto.getIdProducto()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.porciones[0].precioFinal").value(50000));
    }

    @Test
    void rechazaPorcionesNoValidasYPrecioAdicionalNegativo() throws Exception {
        Usuario admin = crearUsuario("admin@example.com", RolNombre.ADMIN);
        Producto producto = crearProducto("Torta", EstadoProducto.ACTIVO);

        mockMvc.perform(post("/api/admin/productos/{id}/porciones", producto.getIdProducto()).header("Authorization", bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("porciones", 0, "precioAdicional", 0))))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/admin/productos/{id}/porciones", producto.getIdProducto()).header("Authorization", bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("porciones", 8, "precioAdicional", -1))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void rechazaPorcionDuplicadaYRelacionConOtroProducto() throws Exception {
        Usuario admin = crearUsuario("admin@example.com", RolNombre.ADMIN);
        Producto productoUno = crearProducto("Uno", EstadoProducto.ACTIVO);
        Producto productoDos = crearProducto("Dos", EstadoProducto.ACTIVO);
        String token = bearer(admin);

        mockMvc.perform(post("/api/admin/productos/{id}/porciones", productoUno.getIdProducto()).header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("porciones", 8, "precioAdicional", 0))))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/admin/productos/{id}/porciones", productoUno.getIdProducto()).header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("porciones", 8, "precioAdicional", 1000))))
                .andExpect(status().isConflict());

        String body = mockMvc.perform(post("/api/admin/productos/{id}/porciones", productoDos.getIdProducto()).header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content(json(Map.of("porciones", 10, "precioAdicional", 2000))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        int idPorcionDos = objectMapper.readTree(body).get("idProductoPorcion").asInt();
        mockMvc.perform(put("/api/admin/productos/{id}/porciones/{porcion}", productoUno.getIdProducto(), idPorcionDos)
                        .header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("porciones", 10, "precioAdicional", 2000))))
                .andExpect(status().isNotFound());
    }

    @Test
    void noEliminaProductoConReferenciaHistorica() throws Exception {
        Usuario admin = crearUsuario("admin@example.com", RolNombre.ADMIN);
        Usuario cliente = crearUsuario("comprador@example.com", RolNombre.CLIENTE);
        Producto producto = crearProducto("Histórico", EstadoProducto.ACTIVO);
        Pedido pedido = new Pedido();
        pedido.setUsuario(cliente);
        pedido.setFecha(LocalDateTime.now());
        pedido.setEstado(EstadoPedido.PENDIENTE);
        pedido.setTotal(BigDecimal.valueOf(40000));
        pedido.setNombreReceptor("Comprador histórico");
        pedido.setTelefonoEntrega("3000000000");
        pedido.setDireccionEntrega("Dirección histórica");
        pedido.setCiudadEntrega("Cali");
        pedido = pedidoRepository.save(pedido);
        DetallePedido detalle = new DetallePedido();
        detalle.setPedido(pedido);
        detalle.setProducto(producto);
        detalle.setCantidad(1);
        detalle.setPrecioUnitario(BigDecimal.valueOf(40000));
        detalle.setSubtotal(BigDecimal.valueOf(40000));
        detallePedidoRepository.save(detalle);

        mockMvc.perform(delete("/api/admin/productos/{id}", producto.getIdProducto()).header("Authorization", bearer(admin)))
                .andExpect(status().isConflict());
    }

    private Producto crearProducto(String nombre, EstadoProducto estado) {
        Producto producto = new Producto();
        producto.setNombre(nombre);
        producto.setDescripcion("Descripción de prueba");
        producto.setCategoria("pasteles");
        producto.setPrecioBase(BigDecimal.valueOf(40000));
        producto.setEstado(estado);
        return productoRepository.save(producto);
    }

    private Usuario crearUsuario(String correo, RolNombre rolNombre) {
        Rol rol = rolRepository.findByNombre(rolNombre).orElseThrow();
        Usuario usuario = new Usuario();
        usuario.setNombre("Usuario " + rolNombre);
        usuario.setCorreo(correo);
        usuario.setContrasena(passwordEncoder.encode("ClaveSegura123"));
        usuario.setRol(rol);
        return usuarioRepository.save(usuario);
    }

    private String bearer(Usuario usuario) {
        return "Bearer " + jwtService.generarToken(usuario);
    }

    private Map<String, Object> productoRequest(String nombre, int precioBase) {
        return Map.of("nombre", nombre, "descripcion", "Descripción", "categoria", "pasteles",
                "precioBase", precioBase, "imagen", "imagen.png");
    }

    private String json(Object value) throws Exception {
        return objectMapper.writeValueAsString(value);
    }
}
