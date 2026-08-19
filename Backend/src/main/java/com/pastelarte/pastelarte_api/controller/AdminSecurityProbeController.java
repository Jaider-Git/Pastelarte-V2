package com.pastelarte.pastelarte_api.controller;

import org.springframework.context.annotation.Profile;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Endpoint disponible solo bajo el perfil test para verificar la autorización ADMIN. */
@RestController
@Profile("test")
@RequestMapping("/api/admin/security-probe")
public class AdminSecurityProbeController {
    @GetMapping
    public ResponseEntity<Void> verifyAdminAccess() {
        return ResponseEntity.ok().build();
    }
}
