package com.pastelarte.pastelarte_api.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "pedido")
@Getter @Setter @NoArgsConstructor
public class Pedido {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_pedido")
    private Integer idPedido;
    @Column(nullable = false)
    private LocalDateTime fecha;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private EstadoPedido estado;
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal total;
    @Column(name = "oculto_cliente", nullable = false)
    private boolean ocultoCliente = false;
    @Column(name = "nombre_receptor", nullable = false, length = 120)
    private String nombreReceptor;
    @Column(name = "telefono_entrega", nullable = false, length = 30)
    private String telefonoEntrega;
    @Column(name = "direccion_entrega", nullable = false, length = 255)
    private String direccionEntrega;
    @Column(name = "ciudad_entrega", nullable = false, length = 100)
    private String ciudadEntrega;
    @Column(name = "barrio_entrega", length = 100)
    private String barrioEntrega;
    @Column(name = "observaciones_entrega", length = 500)
    private String observacionesEntrega;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_usuario", nullable = false)
    private Usuario usuario;
    @OneToMany(mappedBy = "pedido", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<DetallePedido> detalles = new ArrayList<>();
    @OneToOne(mappedBy = "pedido", cascade = CascadeType.ALL, orphanRemoval = true)
    private Pago pago;
}
