package com.pastelarte.pastelarte_api.entities;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "metodo_pago")
@Getter @Setter @NoArgsConstructor
public class MetodoPago {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_metodo_pago")
    private Integer idMetodoPago;
    @Column(nullable = false, unique = true, length = 30)
    private String codigo;
    @Column(nullable = false, length = 80)
    private String nombre;
    @Column(nullable = false)
    private Boolean activo = true;
    @OneToMany(mappedBy = "metodoPago")
    private List<Pago> pagos = new ArrayList<>();
}
