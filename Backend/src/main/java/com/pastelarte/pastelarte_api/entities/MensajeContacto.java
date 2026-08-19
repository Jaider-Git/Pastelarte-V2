package com.pastelarte.pastelarte_api.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

@Entity
@Table(name = "mensaje_contacto")
@Getter @Setter @NoArgsConstructor
public class MensajeContacto {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_mensaje")
    private Integer idMensaje;
    @Column(nullable = false, length = 120)
    private String nombre;
    @Column(nullable = false)
    private String correo;
    @Column(length = 30)
    private String telefono;
    @Lob @Column(nullable = false)
    private String mensaje;
    @Column(nullable = false)
    private LocalDateTime fecha;
    @Column(nullable = false)
    private Boolean leido = false;
}
