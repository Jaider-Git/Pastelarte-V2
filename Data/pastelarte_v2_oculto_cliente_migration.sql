-- Pastelarte V2: preferencia de visibilidad del pedido para su cliente propietario.
-- Ejecutar UNA sola vez, manualmente, sobre `pastelarte_v2` y después de un respaldo.
-- No elimina ni altera pedidos históricos; todos los registros existentes quedan visibles.

USE pastelarte_v2;

ALTER TABLE pedido
  ADD COLUMN oculto_cliente BOOLEAN NOT NULL DEFAULT FALSE AFTER total;
