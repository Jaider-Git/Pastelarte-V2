package com.pastelarte.pastelarte_api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pastelarte.pastelarte_api.entities.Rol;
import com.pastelarte.pastelarte_api.entities.RolNombre;
import com.pastelarte.pastelarte_api.entities.Usuario;
import com.pastelarte.pastelarte_api.repository.RolRepository;
import com.pastelarte.pastelarte_api.repository.DetallePedidoRepository;
import com.pastelarte.pastelarte_api.repository.PedidoRepository;
import com.pastelarte.pastelarte_api.repository.ProductoRepository;
import com.pastelarte.pastelarte_api.repository.PagoRepository;
import com.pastelarte.pastelarte_api.repository.UsuarioRepository;
import com.pastelarte.pastelarte_api.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SeguridadAutenticacionIntegrationTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UsuarioRepository usuarioRepository;
    @Autowired private DetallePedidoRepository detallePedidoRepository;
    @Autowired private PedidoRepository pedidoRepository;
    @Autowired private ProductoRepository productoRepository;
    @Autowired private PagoRepository pagoRepository;
    @Autowired private RolRepository rolRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JwtService jwtService;

    @BeforeEach
    void limpiarUsuarios() {
        pagoRepository.deleteAll();
        detallePedidoRepository.deleteAll();
        pedidoRepository.deleteAll();
        productoRepository.deleteAll();
        usuarioRepository.deleteAll();
    }

    @Test
    void registraClienteConContrasenaBcrypt() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of(
                                "nombre", "Ana Cliente",
                                "correo", "ANA@EXAMPLE.COM",
                                "contrasena", "ClaveSegura123",
                                "direccion", "Calle 1",
                                "telefono", "3000000000"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.correo").value("ana@example.com"))
                .andExpect(jsonPath("$.rol").value("CLIENTE"))
                .andExpect(jsonPath("$.contrasena").doesNotExist());

        Usuario usuario = usuarioRepository.findByCorreo("ana@example.com").orElseThrow();
        assertThat(usuario.getContrasena()).isNotEqualTo("ClaveSegura123");
        assertThat(passwordEncoder.matches("ClaveSegura123", usuario.getContrasena())).isTrue();
    }

    @Test
    void rechazaCorreoDuplicadoDespuesDeNormalizarlo() throws Exception {
        registrar("ana@example.com", "ClaveSegura123");

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("nombre", "Otra Ana", "correo", "ANA@EXAMPLE.COM",
                                "contrasena", "ClaveSegura123"))))
                .andExpect(status().isConflict());
    }

    @Test
    void loginCorrectoDevuelveJwtValido() throws Exception {
        registrar("ana@example.com", "ClaveSegura123");

        String body = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("correo", "ANA@EXAMPLE.COM", "contrasena", "ClaveSegura123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tipoToken").value("Bearer"))
                .andExpect(jsonPath("$.rol").value("CLIENTE"))
                .andExpect(jsonPath("$.usuario.contrasena").doesNotExist())
                .andReturn().getResponse().getContentAsString();

        String token = objectMapper.readTree(body).get("token").asText();
        assertThat(jwtService.esTokenValido(token, "ana@example.com")).isTrue();
    }

    @Test
    void loginConContrasenaIncorrectaDevuelve401() throws Exception {
        registrar("ana@example.com", "ClaveSegura123");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("correo", "ana@example.com", "contrasena", "Incorrecta123"))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void endpointProtegidoSinTokenDevuelve401() throws Exception {
        mockMvc.perform(get("/api/usuarios/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void jwtInvalidoDevuelve401Json() throws Exception {
        mockMvc.perform(get("/api/usuarios/me").header("Authorization", "Bearer token-invalido"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.error").exists());
    }

    @Test
    void jwtDeUsuarioEliminadoDevuelve401Json() throws Exception {
        Usuario usuario = crearUsuario("eliminado@example.com", RolNombre.CLIENTE);
        String token = bearer(usuario);
        usuarioRepository.delete(usuario);

        mockMvc.perform(get("/api/usuarios/me").header("Authorization", token))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void clienteNoPuedeAccederARutaAdmin() throws Exception {
        Usuario cliente = crearUsuario("cliente@example.com", RolNombre.CLIENTE);

        mockMvc.perform(get("/api/admin/security-probe")
                        .header("Authorization", bearer(cliente)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void adminPuedeAccederARutaAdmin() throws Exception {
        Usuario admin = crearUsuario("admin@example.com", RolNombre.ADMIN);

        mockMvc.perform(get("/api/admin/security-probe")
                        .header("Authorization", bearer(admin)))
                .andExpect(status().isOk());
    }

    @Test
    void identidadSeObtieneDelTokenYNoDeIdUsuarioEnviado() throws Exception {
        Usuario ana = crearUsuario("ana@example.com", RolNombre.CLIENTE);
        Usuario otroUsuario = crearUsuario("otro@example.com", RolNombre.CLIENTE);

        mockMvc.perform(get("/api/usuarios/me?idUsuario=" + otroUsuario.getIdUsuario())
                        .header("Authorization", bearer(ana)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.idUsuario").value(ana.getIdUsuario()))
                .andExpect(jsonPath("$.correo").value("ana@example.com"));
    }

    private void registrar(String correo, String contrasena) throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("nombre", "Usuario Prueba", "correo", correo, "contrasena", contrasena))))
                .andExpect(status().isCreated());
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

    private String json(Object body) throws Exception {
        return objectMapper.writeValueAsString(body);
    }
}
