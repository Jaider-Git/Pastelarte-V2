# Checklist manual final — Pastelarte V2

Esta lista comienza sin marcar deliberadamente. Debe ejecutarse con una instalación limpia de `pastelarte_v2`, backend en `:8080` y frontend en `:5173`. Use cuentas de prueba separadas CLIENTE y ADMIN; no reutilice contraseñas reales.

## Preparación desde cero

- [ ] Respaldar cualquier base existente que se quiera conservar.
- [ ] Ejecutar `Data/pastelarte_v2_schema.sql` sobre MySQL.
- [ ] Ejecutar `Data/pastelarte_v2_catalogo_seed.sql` y comprobar que repetirlo no duplica productos.
- [ ] Configurar credenciales, `JWT_SECRET`, CORS y directorio de uploads sin exponer secretos.
- [ ] Iniciar backend y confirmar que no modifica el esquema automáticamente.
- [ ] Iniciar `Fronted/` en `http://localhost:5173` y comprobar consola/red sin errores relevantes.

## Responsive y navegación

- [ ] Revisar inicio, catálogo, producto, personalización, carrito, pago, perfil y ADMIN en escritorio.
- [ ] Repetir en tablet, verificando navegación, formularios y tablas.
- [ ] Repetir en móvil; comprobar menú, botones, imágenes, diálogos y ausencia de desbordamiento horizontal.
- [ ] Confirmar que ADMIN prioriza el panel y no muestra el carrito como acción principal.

## Autenticación y permisos

- [ ] Registrar CLIENTE, validar errores y confirmar que no puede elegir ADMIN.
- [ ] Probar login correcto, contraseña incorrecta, logout y sesión expirada/inválida.
- [ ] Confirmar que un 401 borra sesión pero conserva `pastelarte_carrito_v2`.
- [ ] Intentar abrir ADMIN como CLIENTE y sin token: UI denegada y API 403/401.
- [ ] Confirmar que manipular rol o IDs en `localStorage` no concede permisos backend.

## Catálogo y carrito

- [ ] Revisar catálogo general y páginas Pasteles, Postres, Cero Azúcar y Adicionales.
- [ ] Confirmar fotografías, precios base, porciones y adicionales del seed real.
- [ ] Confirmar que productos INACTIVO no aparecen públicamente y que no existe stock ficticio.
- [ ] Agregar porciones diferentes, cambiar cantidades, eliminar, vaciar y recargar el navegador.
- [ ] Confirmar combinación de líneas iguales y separación de personalizaciones diferentes.

## Personalización y archivos

- [ ] Configurar tamaño, sabor, decoración, mensaje y descripción; revisar estimación visual.
- [ ] Subir referencia JPEG, PNG y WebP autenticado; validar rechazo de extensión/MIME y más de 5 MB.
- [ ] Confirmar que el carrito conserva solo la ruta retornada y nunca Base64.
- [ ] Confirmar desde ADMIN que la referencia privada se abre únicamente mediante el pedido autorizado.

## Checkout y pagos

- [ ] Completar checkout EFECTIVO y comparar total estimado con total definitivo del backend.
- [ ] Confirmar que el carrito solo se vacía después del checkout exitoso.
- [ ] Completar checkout NEQUI y subir un comprobante real JPEG/PNG/WebP.
- [ ] Simular fallo de subida posterior al checkout: conservar ID de pedido/pago y reintentar sin duplicar pedido.
- [ ] Confirmar que el payload no contiene `idUsuario`, rol, precio, subtotal, total, costo extra ni estados.

## Perfil y pedidos del cliente

- [ ] Cargar perfil desde `/api/usuarios/me` y editar únicamente nombre, dirección y teléfono.
- [ ] Confirmar que no se puede editar email, rol, contraseña, ID ni otro usuario.
- [ ] Revisar lista y detalle de pedidos: fechas, estados, método, pago, precios históricos y personalización.
- [ ] Intentar consultar un pedido ajeno y confirmar rechazo backend.
- [ ] Rechazar un pago NEQUI como ADMIN y reenviar comprobante desde Mis pedidos sin crear otro checkout.

## Administración

- [ ] Crear y editar producto con ruta de asset existente.
- [ ] Cargar una imagen de producto y comprobar nombre UUID, visualización pública y ausencia de Base64.
- [ ] Activar/desactivar producto y comprobar efecto en catálogo.
- [ ] Crear, editar, activar/desactivar y eliminar porciones; probar duplicados y valores inválidos.
- [ ] Intentar eliminar un producto con referencias históricas y comprobar conflicto seguro.
- [ ] Revisar pedidos y detalles completos, incluyendo datos de personalización.
- [ ] Probar únicamente transiciones válidas y confirmar rechazo de saltos o `EN_RUTA`.
- [ ] Abrir comprobante privado autenticado; comprobar 401/403 para no autorizados.
- [ ] Aprobar NEQUI: pago PAGADO y pedido CONFIRMADO.
- [ ] Rechazar NEQUI: pago RECHAZADO y pedido PENDIENTE.

## Cierre de seguridad

- [ ] Confirmar mediante DevTools que todas las rutas protegidas envían Bearer y que no hay endpoints heredados.
- [ ] Confirmar que comprobantes y referencias privadas no son accesibles por URL pública directa.
- [ ] Confirmar que rutas manipuladas (`..`, nombres originales) no permiten leer otros archivos.
- [ ] Confirmar que precios, propietario y estados solo cambian según reglas backend.
- [ ] Revisar directorio de uploads y base de datos: solo rutas relativas, sin BLOB, LONGTEXT de imagen ni `data:`.
