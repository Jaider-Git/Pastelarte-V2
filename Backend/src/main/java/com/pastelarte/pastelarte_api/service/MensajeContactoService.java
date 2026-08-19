package com.pastelarte.pastelarte_api.service;

import com.pastelarte.pastelarte_api.dto.MensajeContactoRequestDTO;
import com.pastelarte.pastelarte_api.dto.MensajeContactoResponseDTO;
import com.pastelarte.pastelarte_api.entities.MensajeContacto;
import com.pastelarte.pastelarte_api.exception.RecursoNoEncontradoException;
import com.pastelarte.pastelarte_api.repository.MensajeContactoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class MensajeContactoService {
    private final MensajeContactoRepository mensajeContactoRepository;

    public void guardar(MensajeContactoRequestDTO request) {
        MensajeContacto mensaje = new MensajeContacto();
        mensaje.setNombre(request.nombre().trim());
        mensaje.setCorreo(request.correo().trim().toLowerCase());
        mensaje.setTelefono(request.telefono());
        mensaje.setMensaje(request.mensaje().trim());
        mensaje.setFecha(LocalDateTime.now());
        mensaje.setLeido(false);
        mensajeContactoRepository.save(mensaje);
    }

    @Transactional(readOnly = true)
    public List<MensajeContactoResponseDTO> listarAdministracion() {
        return mensajeContactoRepository.findAllByOrderByFechaDesc().stream().map(this::aResponse).toList();
    }

    @Transactional
    public MensajeContactoResponseDTO cambiarLeido(Integer id, Boolean leido) {
        MensajeContacto mensaje = mensajeContactoRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Mensaje no encontrado."));
        mensaje.setLeido(leido);
        return aResponse(mensajeContactoRepository.save(mensaje));
    }

    private MensajeContactoResponseDTO aResponse(MensajeContacto mensaje) {
        return new MensajeContactoResponseDTO(mensaje.getIdMensaje(), mensaje.getNombre(), mensaje.getCorreo(),
                mensaje.getTelefono(), mensaje.getMensaje(), mensaje.getFecha(), mensaje.getLeido());
    }
}
