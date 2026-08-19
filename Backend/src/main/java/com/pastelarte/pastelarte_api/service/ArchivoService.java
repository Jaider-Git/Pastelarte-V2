package com.pastelarte.pastelarte_api.service;

import com.pastelarte.pastelarte_api.config.StorageProperties;
import com.pastelarte.pastelarte_api.exception.SolicitudInvalidaException;
import lombok.RequiredArgsConstructor;
import com.pastelarte.pastelarte_api.exception.RecursoNoEncontradoException;
import org.springframework.core.io.FileSystemResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ArchivoService {
    private static final Set<String> EXTENSIONES = Set.of("jpg", "jpeg", "png", "webp");
    private static final Set<String> MIME_TYPES = Set.of("image/jpeg", "image/png", "image/webp");
    private final StorageProperties properties;

    public String guardarImagen(MultipartFile archivo, String categoria) {
        if (archivo == null || archivo.isEmpty()) throw new SolicitudInvalidaException("Debe adjuntar un archivo.");
        if (archivo.getSize() > properties.getMaxFileSizeBytes()) throw new SolicitudInvalidaException("El archivo excede el tamaño permitido.");
        String extension = extensionSegura(archivo);
        if (!MIME_TYPES.contains(archivo.getContentType())) throw new SolicitudInvalidaException("Tipo MIME no permitido.");
        Path base = Path.of(properties.getBasePath()).toAbsolutePath().normalize();
        Path directorio = base.resolve(categoria).normalize();
        if (!directorio.startsWith(base)) throw new SolicitudInvalidaException("Ruta de almacenamiento inválida.");
        String nombre = UUID.randomUUID() + "." + extension;
        Path destino = directorio.resolve(nombre);
        try {
            Files.createDirectories(directorio);
            Files.copy(archivo.getInputStream(), destino, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException exception) {
            throw new SolicitudInvalidaException("No fue posible guardar el archivo.");
        }
        registrarLimpiezaEnRollback(destino);
        return categoria + "/" + nombre;
    }

    public ArchivoDescarga cargarPrivado(String rutaRelativa, String categoriaPermitida) {
        if (rutaRelativa == null || rutaRelativa.isBlank()) {
            throw new RecursoNoEncontradoException("Archivo no encontrado.");
        }
        String rutaNormalizada = rutaRelativa.replace('\\', '/');
        if (!rutaNormalizada.startsWith(categoriaPermitida + "/")) {
            throw new RecursoNoEncontradoException("Archivo no encontrado.");
        }
        Path base = Path.of(properties.getBasePath()).toAbsolutePath().normalize();
        Path directorioPermitido = base.resolve(categoriaPermitida).normalize();
        Path archivo = base.resolve(rutaNormalizada).normalize();
        if (!archivo.startsWith(directorioPermitido) || !Files.isRegularFile(archivo)) {
            throw new RecursoNoEncontradoException("Archivo no encontrado.");
        }
        try {
            String tipoContenido = Files.probeContentType(archivo);
            if (tipoContenido == null || !MIME_TYPES.contains(tipoContenido)) tipoContenido = "application/octet-stream";
            return new ArchivoDescarga(new FileSystemResource(archivo), tipoContenido, archivo.getFileName().toString());
        } catch (IOException exception) {
            throw new RecursoNoEncontradoException("Archivo no encontrado.");
        }
    }

    private String extensionSegura(MultipartFile archivo) {
        String nombre = archivo.getOriginalFilename() == null ? "" : archivo.getOriginalFilename();
        int punto = nombre.lastIndexOf('.');
        String extension = punto < 0 ? "" : nombre.substring(punto + 1).toLowerCase(Locale.ROOT);
        if (!EXTENSIONES.contains(extension)) throw new SolicitudInvalidaException("Extensión de archivo no permitida.");
        return extension;
    }

    private void registrarLimpiezaEnRollback(Path destino) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) return;
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override public void afterCompletion(int status) {
                if (status == STATUS_ROLLED_BACK) {
                    try { Files.deleteIfExists(destino); } catch (IOException ignored) { }
                }
            }
        });
    }
}
