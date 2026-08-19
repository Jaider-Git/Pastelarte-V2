-- Pastelarte V2: datos maestros del catálogo heredado.
-- Fuente: Data/pastelarte.sql.
--
-- Este script NO borra datos, NO migra información transaccional y NO conserva
-- los id_producto originales. Debe revisarse y ejecutarse manualmente sobre
-- pastelarte_v2 después de aplicar pastelarte_v2_schema.sql.
--
-- Exclusiones deliberadas:
--   * ID original 25: registro incompleto, sin imagen ni porciones y redundante.
--   * IDs originales 29-34: diseños personalizados históricos asociados a personas.
--   * ID original 35: producto artificial del flujo de cotización eliminado en V2.

USE pastelarte_v2;

DROP TEMPORARY TABLE IF EXISTS tmp_catalogo_v2;

CREATE TEMPORARY TABLE tmp_catalogo_v2 (
  codigo_origen VARCHAR(30) NOT NULL,
  nombre VARCHAR(150) NOT NULL,
  descripcion LONGTEXT NULL,
  categoria VARCHAR(80) NOT NULL,
  precio_base DECIMAL(12,2) NOT NULL,
  imagen VARCHAR(500) NULL,
  precio_8 DECIMAL(12,2) NOT NULL,
  precio_12 DECIMAL(12,2) NOT NULL,
  precio_16 DECIMAL(12,2) NOT NULL,
  PRIMARY KEY (codigo_origen)
);

INSERT INTO tmp_catalogo_v2
  (codigo_origen, nombre, descripcion, categoria, precio_base, imagen,
   precio_8, precio_12, precio_16)
VALUES
  ('LEGACY-2', 'Torta de fresa', 'Bizcochuelo suave con crema de fresa natural.', 'pastel', 40000.00, 'imagen/torta de fresa.png', 0.00, 10000.00, 20000.00),
  ('LEGACY-3', 'Combinado', 'Mitad vainilla y mitad chocolate: un sabor equilibrado.', 'pastel', 55000.00, 'imagen/Pasteles/Combinado.jpg', 0.00, 14000.00, 28000.00),
  ('LEGACY-4', 'Chocomaní', 'Chocolate intenso con el toque crocante del maní.', 'pastel', 40000.00, 'imagen/Pasteles/CHOCOMANI.jpg', 0.00, 10000.00, 20000.00),
  ('LEGACY-5', 'Chocolate', 'Bizcochuelo húmedo y rico en cacao puro.', 'pastel', 35000.00, 'imagen/Pasteles/CHOCOLATE.jpg', 0.00, 9000.00, 18000.00),
  ('LEGACY-6', 'Vainilla con arequipe', 'Esponjoso pastel de vainilla con relleno cremoso de arequipe.', 'pastel', 48000.00, 'imagen/Pasteles/VAINILLA-CON-AREQUIPE.jpg', 0.00, 12000.00, 24000.00),
  ('LEGACY-7', 'Vainilla chía', 'Pastel ligero de vainilla con chía que aporta una textura sutil.', 'ceroazucar', 45000.00, 'imagen/CeroAzucar/Cero-Azucar-Vainilla-Con-Chia.jpg', 0.00, 11000.00, 22000.00),
  ('LEGACY-8', 'Vainilla con chocolate', 'Bizcocho suave de vainilla con una capa de cacao sin azúcar.', 'ceroazucar', 40000.00, 'imagen/CeroAzucar/Cero-Azucar-Vainilla-con-Chocolate.jpg', 0.00, 10000.00, 20000.00),
  ('LEGACY-9', 'Vainilla con coco', 'Esponjoso bizcocho de vainilla con un toque tropical de coco.', 'ceroazucar', 25000.00, 'imagen/CeroAzucar/Cero-Azucar-Vainilla-con-Coco.jpg', 0.00, 6000.00, 12000.00),
  ('LEGACY-10', 'Galletas rizadas', 'Galletas crujientes y ligeras, con dulzor natural sin azúcar.', 'ceroazucar', 25000.00, 'imagen/CeroAzucar/CeroAzucar.jpg', 0.00, 6000.00, 12000.00),
  ('LEGACY-11', 'Cocadas', 'Dulce de coco rallado con textura tierna y aroma natural.', 'ceroazucar', 25000.00, 'imagen/CeroAzucar/COCADA.jpg', 0.00, 6000.00, 12000.00),
  ('LEGACY-12', 'Panderos/Cubanos', 'Galletas suaves, aireadas y de sabor tradicional.', 'ceroazucar', 25000.00, 'imagen/CeroAzucar/PANDERO.jpg', 0.00, 6000.00, 12000.00),
  ('LEGACY-13', 'Pionono', 'Delicado pionono relleno con crema y sabor equilibrado.', 'postres', 45000.00, 'imagen/Postres/PIONONO.jpg', 0.00, 11000.00, 22000.00),
  ('LEGACY-14', 'Tres Leches Genovesa', 'Genovesa clásica y esponjosa, con capas de crema.', 'postres', 40000.00, 'imagen/Postres/3-LECHES-GENOVESA.jpg', 0.00, 10000.00, 20000.00),
  ('LEGACY-15', 'Manjar Español', 'Manjar preparado con receta tradicional y cobertura suave.', 'postres', 25000.00, 'imagen/Postres/MANJAR-ESAPANOL.jpg', 0.00, 6000.00, 12000.00),
  ('LEGACY-16', 'Napoleón', 'Napoleón crocante con crema pastelera fina.', 'postres', 25000.00, 'imagen/Postres/NAPOLEON.jpg', 0.00, 6000.00, 12000.00),
  ('LEGACY-17', 'Selva Negra', 'Selva Negra con trozos de cereza y chocolate rallado.', 'postres', 25000.00, 'imagen/Postres/SELVA-NEGRA_.jpg', 0.00, 6000.00, 12000.00),
  ('LEGACY-18', 'Trufa de chocolate', 'Trufa intensa con ganache y detalles dorados.', 'postres', 25000.00, 'imagen/Postres/TRUFAS.jpg', 0.00, 6000.00, 12000.00),
  ('LEGACY-19', 'Tres Leches Arequipe', 'Bizcochuelo húmedo con mezcla de leches y un suave toque de arequipe.', 'adicionales', 45000.00, 'imagen/Adicionales/EMPACADO-ARQUIPE.jpg', 0.00, 11000.00, 22000.00),
  ('LEGACY-20', 'Tres Leches Chocolate', 'Pastel esponjoso bañado en leches con cacao intenso.', 'adicionales', 40000.00, 'imagen/Adicionales/EMPACADO-CHOCOLATE.jpg', 0.00, 10000.00, 20000.00),
  ('LEGACY-21', 'Tres Leches Tradicional', 'Clásica textura húmeda con sabor equilibrado y cremoso.', 'adicionales', 25000.00, 'imagen/Adicionales/EMPACADO-TRADICIONAL.jpg', 0.00, 6000.00, 12000.00),
  ('LEGACY-22', 'Tropical de frutas', 'Bizcocho suave con una mezcla fresca de frutas naturales.', 'adicionales', 25000.00, 'imagen/Adicionales/EMPACADO-TROPICAL-DEL-FRUTAS.jpg', 0.00, 6000.00, 12000.00),
  ('LEGACY-23', 'Napoleón', 'Hojaldre crujiente con crema suave y dulzor delicado.', 'adicionales', 30000.00, 'imagen/Adicionales/Napoleon.jpg', 0.00, 8000.00, 15000.00),
  ('LEGACY-26', 'Vainilla Dama', 'Suave bizcocho con aroma dulce y textura esponjosa.', 'pastel', 45000.00, 'imagen/Pasteles/VAINILLA-DAMA.jpg', 0.00, 11000.00, 22000.00);

START TRANSACTION;

-- La pareja nombre + categoría funciona como clave natural para este seed.
-- La ruta de imagen sirve como segunda señal para reconocer una carga previa
-- con nombres antiguos. No se insertan IDs heredados.
INSERT INTO producto
  (nombre, descripcion, categoria, precio_base, imagen, estado)
SELECT
  semilla.nombre,
  semilla.descripcion,
  semilla.categoria,
  semilla.precio_base,
  semilla.imagen,
  'ACTIVO'
FROM tmp_catalogo_v2 semilla
WHERE NOT EXISTS (
  SELECT 1
  FROM producto existente
  WHERE (existente.nombre = semilla.nombre
         AND existente.categoria = semilla.categoria)
     OR (semilla.imagen IS NOT NULL
         AND existente.imagen = semilla.imagen)
);

-- Cada texto heredado "8 porciones:...,12 porciones:...,16 porciones:..."
-- se convierte en tres filas normalizadas y activas.
INSERT INTO producto_porcion
  (id_producto, porciones, precio_adicional, estado)
SELECT
  producto_destino.id_producto,
  opcion.porciones,
  CASE opcion.porciones
    WHEN 8 THEN semilla.precio_8
    WHEN 12 THEN semilla.precio_12
    WHEN 16 THEN semilla.precio_16
  END,
  'ACTIVO'
FROM tmp_catalogo_v2 semilla
JOIN producto producto_destino
  ON producto_destino.id_producto = (
    SELECT MIN(coincidente.id_producto)
    FROM producto coincidente
    WHERE (coincidente.nombre = semilla.nombre
           AND coincidente.categoria = semilla.categoria)
       OR (semilla.imagen IS NOT NULL
           AND coincidente.imagen = semilla.imagen)
  )
CROSS JOIN (
  SELECT 8 AS porciones
  UNION ALL SELECT 12
  UNION ALL SELECT 16
) opcion
WHERE NOT EXISTS (
  SELECT 1
  FROM producto_porcion existente
  WHERE existente.id_producto = producto_destino.id_producto
    AND existente.porciones = opcion.porciones
);

COMMIT;

DROP TEMPORARY TABLE IF EXISTS tmp_catalogo_v2;

-- Resultado esperado sobre una base V2 sin catálogo previo:
--   23 productos ACTIVO y 69 filas producto_porcion ACTIVO.
-- Los métodos EFECTIVO y NEQUI ya son sembrados de forma idempotente por
-- pastelarte_v2_schema.sql y no se duplican en este archivo.
