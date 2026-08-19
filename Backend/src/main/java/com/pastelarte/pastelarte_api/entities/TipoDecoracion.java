package com.pastelarte.pastelarte_api.entities;

import java.math.BigDecimal;

public enum TipoDecoracion {
    NINGUNA(BigDecimal.ZERO),
    BASICA(BigDecimal.valueOf(5_000)),
    ESPECIAL(BigDecimal.valueOf(10_000)),
    PREMIUM(BigDecimal.valueOf(15_000)),
    DISENO_COMPLETO(BigDecimal.valueOf(20_000));

    private final BigDecimal costoExtra;

    TipoDecoracion(BigDecimal costoExtra) {
        this.costoExtra = costoExtra;
    }

    public BigDecimal getCostoExtra() {
        return costoExtra;
    }
}
