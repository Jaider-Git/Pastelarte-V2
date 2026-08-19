package com.pastelarte.pastelarte_api.service;

import com.pastelarte.pastelarte_api.dto.PersonalizacionCheckoutDTO;
import com.pastelarte.pastelarte_api.entities.Personalizacion;
import com.pastelarte.pastelarte_api.entities.TipoDecoracion;
import com.pastelarte.pastelarte_api.exception.SolicitudInvalidaException;
import org.springframework.stereotype.Service;
import java.util.Locale;

@Service
public class PersonalizacionService {
    /** Construye la personalización para un detalle; el detalle la persiste por cascada en checkout. */
    public Personalizacion crearDesdeSolicitud(PersonalizacionCheckoutDTO request) {
        if (request.tipoDecoracion() == null) {
            throw new SolicitudInvalidaException("El tipo de decoración es obligatorio.");
        }
        validarImagen(request.imagen());
        Personalizacion personalizacion = new Personalizacion();
        personalizacion.setTamano(request.tamano());
        personalizacion.setSabor(request.sabor());
        TipoDecoracion tipoDecoracion = request.tipoDecoracion();
        personalizacion.setTipoDecoracion(tipoDecoracion);
        personalizacion.setMensaje(request.mensaje());
        personalizacion.setDescripcion(request.descripcion());
        personalizacion.setImagen(request.imagen());
        personalizacion.setCostoExtra(tipoDecoracion.getCostoExtra());
        return personalizacion;
    }

    private void validarImagen(String imagen) {
        if (imagen != null && imagen.trim().toLowerCase(Locale.ROOT).startsWith("data:")) {
            throw new SolicitudInvalidaException("La imagen de referencia debe ser una ruta de archivo, no Base64.");
        }
    }
}
