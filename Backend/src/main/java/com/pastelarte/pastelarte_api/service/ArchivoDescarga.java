package com.pastelarte.pastelarte_api.service;

import org.springframework.core.io.Resource;

public record ArchivoDescarga(Resource recurso, String tipoContenido, String nombreArchivo) { }
