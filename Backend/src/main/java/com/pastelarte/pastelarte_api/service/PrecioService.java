package com.pastelarte.pastelarte_api.service;

import com.pastelarte.pastelarte_api.entities.Producto;
import com.pastelarte.pastelarte_api.entities.ProductoPorcion;
import com.pastelarte.pastelarte_api.entities.Personalizacion;
import org.springframework.stereotype.Service;
import java.math.BigDecimal;

@Service
public class PrecioService {
    public BigDecimal calcularPrecioBaseMasPorcion(Producto producto, ProductoPorcion porcion) {
        BigDecimal adicionalPorcion = porcion == null ? BigDecimal.ZERO : porcion.getPrecioAdicional();
        return producto.getPrecioBase().add(adicionalPorcion);
    }

    public BigDecimal calcularPrecioUnitario(Producto producto, ProductoPorcion porcion, BigDecimal costoExtraPersonalizacion) {
        BigDecimal extra = costoExtraPersonalizacion == null ? BigDecimal.ZERO : costoExtraPersonalizacion;
        return calcularPrecioBaseMasPorcion(producto, porcion).add(extra);
    }

    public BigDecimal calcularPrecioUnitario(Producto producto, ProductoPorcion porcion, Personalizacion personalizacion) {
        BigDecimal costoExtra = personalizacion == null ? BigDecimal.ZERO : personalizacion.getCostoExtra();
        return calcularPrecioUnitario(producto, porcion, costoExtra);
    }

    public BigDecimal calcularSubtotal(BigDecimal precioUnitario, Integer cantidad) {
        return precioUnitario.multiply(BigDecimal.valueOf(cantidad));
    }
}
