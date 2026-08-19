# Pastelarte — Design System

## 1. Dirección visual

Pastelarte debe sentirse como una pastelería artesanal moderna, elegante, cálida y confiable.

La referencia visual principal es la landing page seleccionada previamente: composición limpia, producto protagonista, abundante espacio en blanco y uso moderado del rosa.

No copiar literalmente la referencia. Debe conservarse la identidad propia de Pastelarte.

## 2. Principios

- Producto y fotografía como protagonistas.
- Diseño limpio antes que decorativo.
- Rosa como acento, no como relleno de toda la interfaz.
- Mucho espacio en blanco.
- Jerarquía tipográfica clara.
- Componentes consistentes.
- Navegación sencilla.
- Responsive desde móvil hasta escritorio.
- La estética nunca debe dificultar una acción de compra.

## 3. Paleta

Colores orientativos:

- Rosa principal: `#E9788F`
- Rosa suave: `#F8DDE3`
- Rosa muy claro: `#FFF3F5`
- Crema: `#FFF9F5`
- Blanco: `#FFFFFF`
- Texto principal: `#302729`
- Texto secundario: `#75676A`
- Bordes: `#EEDFE2`

Usar el rosa principal para CTA, estados activos y pequeños acentos.

Evitar grandes superficies de rosa saturado.

## 4. Tipografía

Combinar:

- Serif elegante para títulos y elementos editoriales.
- Sans-serif limpia para navegación, formularios, botones, precios y contenido funcional.

Opciones apropiadas:
- Playfair Display o DM Serif Display para títulos.
- Inter, Manrope o DM Sans para interfaz.

No abusar de cursivas ni tipografía decorativa.

## 5. Landing page

Orden recomendado:

Header
→ Hero
→ Categorías
→ Productos destacados
→ Personalización
→ Beneficios
→ CTA final
→ Footer

### Hero

Debe ser visualmente fuerte pero simple.

- Titular corto.
- Una frase secundaria.
- CTA principal: `Ver catálogo`.
- CTA secundario: `Personaliza el tuyo`.
- Fotografía grande de un pastel como protagonista.

Evitar llenar el hero de badges, estadísticas o mensajes promocionales.

## 6. Header

Debe incluir:

- Logo Pastelarte.
- Inicio.
- Productos.
- Personaliza tu pastel.
- Nosotros.
- Contacto.
- Búsqueda si aporta valor.
- Cuenta/perfil.
- Carrito.

En móvil utilizar navegación compacta.

El carrito debe mostrar de forma discreta la cantidad de productos.

## 7. Catálogo y productos

Las tarjetas deben priorizar:

1. fotografía;
2. nombre;
3. precio;
4. porciones disponibles;
5. acción de compra.

Usar tarjetas limpias, sombras muy sutiles y bordes moderados.

No crear una cuadrícula llena de badges o información innecesaria.

`ACTIVO/INACTIVO` significa disponibilidad/visibilidad en catálogo, NO stock.

Pastelarte no maneja inventario de unidades.

## 8. Personalización

La experiencia debe sentirse guiada, no como un formulario administrativo.

Permitir seleccionar claramente:

- producto;
- porción;
- sabor;
- tipo de decoración;
- mensaje;
- descripción;
- imagen de referencia.

Mostrar el precio estimado conforme cambian las opciones, pero recordar que el backend es la fuente definitiva del precio.

Las imágenes se manejan como archivos y URLs/rutas proporcionadas por la API.

Nunca utilizar Base64 como mecanismo de persistencia.

## 9. Carrito y checkout

El carrito debe permitir entender rápidamente:

- producto;
- imagen;
- porción;
- personalización;
- cantidad;
- precio;
- subtotal.

Checkout debe reducir distracciones y mostrar claramente:

- resumen del pedido;
- total;
- método de pago;
- comprobante cuando corresponda;
- acción final.

El frontend nunca será la fuente de verdad para precios o estados.

## 10. Autenticación y perfil

Login y registro deben ser simples y visualmente coherentes con la tienda.

El perfil debe priorizar:

- datos personales;
- historial de pedidos;
- estado del pedido;
- información de pago.

Evitar convertir el perfil en un dashboard innecesariamente complejo.

## 11. Administración

El panel ADMIN puede ser más funcional que la tienda pública.

Priorizar:

- legibilidad;
- tablas claras;
- filtros;
- estados;
- acciones inequívocas;
- buena visualización de pedidos, pagos y productos.

Debe conservar elementos visuales de Pastelarte sin sacrificar eficiencia por decoración.

## 12. Estados UX

Toda operación asíncrona importante debe contemplar:

- loading;
- vacío;
- éxito;
- error;
- acceso no autorizado.

Usar skeletons o indicadores discretos cuando aporten valor.

Los errores deben explicar qué ocurrió y, cuando sea posible, qué puede hacer el usuario.

## 13. Responsive

Diseñar para:

- móvil;
- tablet;
- escritorio.

No limitarse a reducir proporcionalmente la versión desktop.

En móvil:

- navegación compacta;
- CTA accesibles;
- tarjetas adaptadas;
- formularios cómodos;
- carrito y checkout fáciles de operar.

## 14. Accesibilidad

- Contraste suficiente.
- Labels reales en formularios.
- Estados de focus visibles.
- Navegación mediante teclado.
- `alt` descriptivo para imágenes relevantes.
- Botones con texto o significado accesible.
- No depender únicamente del color para comunicar estados.

## 15. Evitar

No usar como recurso visual recurrente:

- glassmorphism;
- gradientes llamativos;
- sombras fuertes;
- exceso de badges;
- tarjetas dentro de tarjetas;
- iconos decorativos innecesarios;
- bordes excesivamente redondeados;
- animaciones constantes;
- textos genéricos de marketing;
- secciones creadas únicamente para llenar espacio;
- estética típica de dashboard SaaS;
- patrones visuales repetitivos propios de templates generados por IA.

Las animaciones deben ser sutiles y tener una función.

## 16. Regla funcional

Este documento define UX y dirección visual.

La API/backend V2 existente es la fuente de verdad para:

- autenticación;
- roles;
- productos;
- porciones;
- precios;
- personalizaciones;
- pedidos;
- pagos;
- estados;
- permisos.

El frontend React debe adaptarse a los contratos reales de la API y nunca duplicar o sustituir reglas de negocio que corresponden al backend.