package com.pastelarte.pastelarte_api.security;

import com.pastelarte.pastelarte_api.entities.Usuario;
import lombok.Getter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import java.util.Collection;
import java.util.List;

@Getter
public class UsuarioPrincipal implements UserDetails {
    private final Integer idUsuario;
    private final String correo;
    private final String contrasena;
    private final Collection<? extends GrantedAuthority> authorities;

    private UsuarioPrincipal(Integer idUsuario, String correo, String contrasena,
                             Collection<? extends GrantedAuthority> authorities) {
        this.idUsuario = idUsuario;
        this.correo = correo;
        this.contrasena = contrasena;
        this.authorities = authorities;
    }

    public static UsuarioPrincipal from(Usuario usuario) {
        String rol = "ROLE_" + usuario.getRol().getNombre().name();
        return new UsuarioPrincipal(usuario.getIdUsuario(), usuario.getCorreo(), usuario.getContrasena(),
                List.of(new SimpleGrantedAuthority(rol)));
    }

    @Override public String getPassword() { return contrasena; }
    @Override public String getUsername() { return correo; }
    @Override public boolean isAccountNonExpired() { return true; }
    @Override public boolean isAccountNonLocked() { return true; }
    @Override public boolean isCredentialsNonExpired() { return true; }
    @Override public boolean isEnabled() { return true; }
}
