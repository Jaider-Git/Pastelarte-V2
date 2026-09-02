-- Pastelarte V2: esquema inicial.
-- Este script crea una base independiente y NO modifica la base `pastelarte`.
-- Ejecutar manualmente en MySQL/MariaDB solo después de conservar un respaldo de la BD original.

CREATE DATABASE IF NOT EXISTS pastelarte_v2
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE pastelarte_v2;

CREATE TABLE IF NOT EXISTS rol (
  id_rol INT NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(30) NOT NULL,
  PRIMARY KEY (id_rol),
  CONSTRAINT uk_rol_nombre UNIQUE (nombre)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS usuario (
  id_usuario INT NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(120) NOT NULL,
  correo VARCHAR(255) NOT NULL,
  contrasena VARCHAR(255) NOT NULL,
  direccion VARCHAR(255) NULL,
  telefono VARCHAR(30) NULL,
  id_rol INT NOT NULL,
  PRIMARY KEY (id_usuario),
  CONSTRAINT uk_usuario_correo UNIQUE (correo),
  CONSTRAINT fk_usuario_rol FOREIGN KEY (id_rol) REFERENCES rol (id_rol)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS producto (
  id_producto INT NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(150) NOT NULL,
  descripcion LONGTEXT NULL,
  categoria VARCHAR(80) NOT NULL,
  precio_base DECIMAL(12,2) NOT NULL,
  imagen VARCHAR(500) NULL,
  estado VARCHAR(20) NOT NULL,
  PRIMARY KEY (id_producto)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS producto_porcion (
  id_producto_porcion INT NOT NULL AUTO_INCREMENT,
  id_producto INT NOT NULL,
  porciones INT NOT NULL,
  precio_adicional DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  estado VARCHAR(20) NOT NULL,
  PRIMARY KEY (id_producto_porcion),
  CONSTRAINT uk_producto_porcion UNIQUE (id_producto, porciones),
  CONSTRAINT fk_producto_porcion_producto FOREIGN KEY (id_producto)
    REFERENCES producto (id_producto)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS metodo_pago (
  id_metodo_pago INT NOT NULL AUTO_INCREMENT,
  codigo VARCHAR(30) NOT NULL,
  nombre VARCHAR(80) NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (id_metodo_pago),
  CONSTRAINT uk_metodo_pago_codigo UNIQUE (codigo)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pedido (
  id_pedido INT NOT NULL AUTO_INCREMENT,
  fecha DATETIME NOT NULL,
  estado VARCHAR(30) NOT NULL,
  total DECIMAL(12,2) NOT NULL,
  oculto_cliente BOOLEAN NOT NULL DEFAULT FALSE,
  nombre_receptor VARCHAR(120) NOT NULL,
  telefono_entrega VARCHAR(30) NOT NULL,
  direccion_entrega VARCHAR(255) NOT NULL,
  ciudad_entrega VARCHAR(100) NOT NULL,
  barrio_entrega VARCHAR(100) NULL,
  observaciones_entrega VARCHAR(500) NULL,
  id_usuario INT NOT NULL,
  PRIMARY KEY (id_pedido),
  CONSTRAINT fk_pedido_usuario FOREIGN KEY (id_usuario) REFERENCES usuario (id_usuario)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS personalizacion (
  id_personalizacion INT NOT NULL AUTO_INCREMENT,
  tamano VARCHAR(100) NULL,
  sabor VARCHAR(100) NULL,
  tipo_decoracion VARCHAR(30) NOT NULL,
  mensaje VARCHAR(255) NULL,
  descripcion LONGTEXT NULL,
  imagen VARCHAR(500) NULL,
  costo_extra DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (id_personalizacion)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS detalle_pedido (
  id_detalle INT NOT NULL AUTO_INCREMENT,
  cantidad INT NOT NULL,
  precio_unitario DECIMAL(12,2) NOT NULL,
  subtotal DECIMAL(12,2) NOT NULL,
  id_pedido INT NOT NULL,
  id_producto INT NOT NULL,
  id_producto_porcion INT NULL,
  id_personalizacion INT NULL,
  PRIMARY KEY (id_detalle),
  CONSTRAINT uk_detalle_personalizacion UNIQUE (id_personalizacion),
  CONSTRAINT fk_detalle_pedido FOREIGN KEY (id_pedido) REFERENCES pedido (id_pedido),
  CONSTRAINT fk_detalle_producto FOREIGN KEY (id_producto) REFERENCES producto (id_producto),
  CONSTRAINT fk_detalle_producto_porcion FOREIGN KEY (id_producto_porcion)
    REFERENCES producto_porcion (id_producto_porcion),
  CONSTRAINT fk_detalle_personalizacion FOREIGN KEY (id_personalizacion)
    REFERENCES personalizacion (id_personalizacion)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pago (
  id_pago INT NOT NULL AUTO_INCREMENT,
  id_pedido INT NOT NULL,
  id_metodo_pago INT NOT NULL,
  estado VARCHAR(20) NOT NULL,
  referencia VARCHAR(150) NULL,
  comprobante VARCHAR(500) NULL,
  fecha DATETIME NOT NULL,
  PRIMARY KEY (id_pago),
  CONSTRAINT uk_pago_pedido UNIQUE (id_pedido),
  CONSTRAINT fk_pago_pedido FOREIGN KEY (id_pedido) REFERENCES pedido (id_pedido),
  CONSTRAINT fk_pago_metodo FOREIGN KEY (id_metodo_pago)
    REFERENCES metodo_pago (id_metodo_pago)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS mensaje_contacto (
  id_mensaje INT NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(120) NOT NULL,
  correo VARCHAR(255) NOT NULL,
  telefono VARCHAR(30) NULL,
  mensaje LONGTEXT NOT NULL,
  fecha DATETIME NOT NULL,
  leido BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (id_mensaje)
) ENGINE=InnoDB;

INSERT INTO rol (nombre) VALUES ('CLIENTE'), ('ADMIN')
ON DUPLICATE KEY UPDATE nombre = VALUES(nombre);

INSERT INTO metodo_pago (codigo, nombre, activo)
VALUES ('EFECTIVO', 'Efectivo', TRUE), ('NEQUI', 'Nequi', TRUE)
ON DUPLICATE KEY UPDATE nombre = VALUES(nombre), activo = VALUES(activo);
