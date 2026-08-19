-- Pastelarte V2: agrega la fotografía histórica de entrega al pedido.
-- Ejecutar UNA sola vez, manualmente, sobre `pastelarte_v2` y después de un respaldo.
-- No elimina tablas ni pedidos. Los pedidos previos se completan con los datos disponibles
-- del usuario y con "No registrado" donde el modelo anterior nunca guardó el dato.

USE pastelarte_v2;

ALTER TABLE pedido
  ADD COLUMN nombre_receptor VARCHAR(120) NULL AFTER total,
  ADD COLUMN telefono_entrega VARCHAR(30) NULL AFTER nombre_receptor,
  ADD COLUMN direccion_entrega VARCHAR(255) NULL AFTER telefono_entrega,
  ADD COLUMN ciudad_entrega VARCHAR(100) NULL AFTER direccion_entrega,
  ADD COLUMN barrio_entrega VARCHAR(100) NULL AFTER ciudad_entrega,
  ADD COLUMN observaciones_entrega VARCHAR(500) NULL AFTER barrio_entrega;

UPDATE pedido p
JOIN usuario u ON u.id_usuario = p.id_usuario
SET p.nombre_receptor = COALESCE(NULLIF(TRIM(u.nombre), ''), 'No registrado'),
    p.telefono_entrega = COALESCE(NULLIF(TRIM(u.telefono), ''), 'No registrado'),
    p.direccion_entrega = COALESCE(NULLIF(TRIM(u.direccion), ''), 'No registrada'),
    p.ciudad_entrega = 'No registrada'
WHERE p.nombre_receptor IS NULL;

ALTER TABLE pedido
  MODIFY COLUMN nombre_receptor VARCHAR(120) NOT NULL,
  MODIFY COLUMN telefono_entrega VARCHAR(30) NOT NULL,
  MODIFY COLUMN direccion_entrega VARCHAR(255) NOT NULL,
  MODIFY COLUMN ciudad_entrega VARCHAR(100) NOT NULL;
