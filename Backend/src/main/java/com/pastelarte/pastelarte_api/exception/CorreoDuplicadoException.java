package com.pastelarte.pastelarte_api.exception;

public class CorreoDuplicadoException extends RuntimeException {
    public CorreoDuplicadoException() {
        super("El correo ya está registrado.");
    }
}
