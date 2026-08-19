package com.pastelarte.pastelarte_api;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pastelarte.pastelarte_api.dto.PersonalizacionCheckoutDTO;
import com.pastelarte.pastelarte_api.entities.EstadoProducto;
import com.pastelarte.pastelarte_api.entities.Personalizacion;
import com.pastelarte.pastelarte_api.entities.Producto;
import com.pastelarte.pastelarte_api.entities.ProductoPorcion;
import com.pastelarte.pastelarte_api.entities.TipoDecoracion;
import com.pastelarte.pastelarte_api.exception.SolicitudInvalidaException;
import com.pastelarte.pastelarte_api.service.PersonalizacionService;
import com.pastelarte.pastelarte_api.service.PrecioService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
class PersonalizacionPrecioIntegrationTests {
    @Autowired private PersonalizacionService personalizacionService;
    @Autowired private PrecioService precioService;
    @Autowired private ObjectMapper objectMapper;

    @Test
    void costoExtraSigueLaTablaDeTiposDeDecoracion() {
        assertCosto(TipoDecoracion.NINGUNA, 0);
        assertCosto(TipoDecoracion.BASICA, 5_000);
        assertCosto(TipoDecoracion.ESPECIAL, 10_000);
        assertCosto(TipoDecoracion.PREMIUM, 15_000);
        assertCosto(TipoDecoracion.DISENO_COMPLETO, 20_000);
    }

    @Test
    void mensajeEImagenNoIncrementanElPrecio() {
        Personalizacion sinExtras = crear(TipoDecoracion.NINGUNA, null, null);
        Personalizacion conMensajeEImagen = crear(TipoDecoracion.NINGUNA, "Feliz cumpleaños", "referencias/torta.png");

        assertThat(sinExtras.getCostoExtra()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(conMensajeEImagen.getCostoExtra()).isEqualByComparingTo(BigDecimal.ZERO);
    }

    @Test
    void costoExtraEnviadoPorClienteNoPuedeManipularElCostoCalculado() throws Exception {
        PersonalizacionCheckoutDTO request = objectMapper.readValue("""
                {"tipoDecoracion":"BASICA","mensaje":"Hola","costoExtra":999999}
                """, PersonalizacionCheckoutDTO.class);

        Personalizacion personalizacion = personalizacionService.crearDesdeSolicitud(request);
        assertThat(personalizacion.getCostoExtra()).isEqualByComparingTo(BigDecimal.valueOf(5_000));
    }

    @Test
    void tipoDecoracionInvalidoEsRechazado() {
        assertThatThrownBy(() -> objectMapper.readValue("{" +
                "\"tipoDecoracion\":\"ULTRA\"}", PersonalizacionCheckoutDTO.class))
                .isInstanceOf(JsonProcessingException.class);
    }

    @Test
    void imagenBase64EsRechazada() {
        assertThatThrownBy(() -> crear(TipoDecoracion.NINGUNA, null, "data:image/png;base64,abc"))
                .isInstanceOf(SolicitudInvalidaException.class);
    }

    @Test
    void precioServiceSumaProductoPorcionYPersonalizacion() {
        Producto producto = new Producto();
        producto.setPrecioBase(BigDecimal.valueOf(40_000));
        producto.setEstado(EstadoProducto.ACTIVO);
        ProductoPorcion porcion = new ProductoPorcion();
        porcion.setProducto(producto);
        porcion.setPorciones(12);
        porcion.setPrecioAdicional(BigDecimal.valueOf(10_000));
        porcion.setEstado(EstadoProducto.ACTIVO);
        Personalizacion personalizacion = crear(TipoDecoracion.PREMIUM, "Mensaje", "referencias/torta.png");

        assertThat(precioService.calcularPrecioUnitario(producto, porcion, personalizacion))
                .isEqualByComparingTo(BigDecimal.valueOf(65_000));
    }

    private void assertCosto(TipoDecoracion tipoDecoracion, long esperado) {
        assertThat(crear(tipoDecoracion, null, null).getCostoExtra())
                .isEqualByComparingTo(BigDecimal.valueOf(esperado));
    }

    private Personalizacion crear(TipoDecoracion tipoDecoracion, String mensaje, String imagen) {
        return personalizacionService.crearDesdeSolicitud(new PersonalizacionCheckoutDTO(
                "12 porciones", "Vainilla", tipoDecoracion, mensaje, "Descripción", imagen));
    }
}
