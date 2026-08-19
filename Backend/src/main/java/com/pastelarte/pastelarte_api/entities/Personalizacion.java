package com.pastelarte.pastelarte_api.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;

@Entity
@Table(name = "personalizacion")
@Getter @Setter @NoArgsConstructor
public class Personalizacion {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_personalizacion")
    private Integer idPersonalizacion;
    @Column(length = 100)
    private String tamano;
    @Column(length = 100)
    private String sabor;
    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_decoracion", nullable = false, length = 30)
    private TipoDecoracion tipoDecoracion;
    @Column(length = 255)
    private String mensaje;
    @Lob
    private String descripcion;
    @Column(length = 500)
    private String imagen;
    @Column(name = "costo_extra", nullable = false, precision = 12, scale = 2)
    private BigDecimal costoExtra;
    @OneToOne(mappedBy = "personalizacion")
    private DetallePedido detallePedido;
}
