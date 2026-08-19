# Pastelarte V2

Pastelarte V2 es una aplicación académica de comercio para una pastelería artesanal. Mantiene un frontend multipágina en HTML, CSS y JavaScript vanilla y una API REST monolítica en Spring Boot. La identidad, los permisos, los precios, la propiedad de los pedidos y sus estados son responsabilidad exclusiva del backend.

## Tecnologías

- Backend: Java 17, Spring Boot 3.2.3, Spring Web, Spring Data JPA, Spring Security y JWT.
- Datos: MySQL para desarrollo y H2 aislado para pruebas.
- Frontend: HTML5, CSS3, JavaScript vanilla y Vite como servidor/build de desarrollo.
- Archivos: almacenamiento local configurable; la base solo conserva rutas relativas.

## Estructura

```text
Backend/   API, seguridad, modelo JPA y pruebas de integración
Data/      esquema V2 y semilla idempotente del catálogo
Fronted/   frontend vanilla multipágina, assets y pruebas Node
```

El nombre `Fronted/` se conserva por compatibilidad con las rutas actuales.

## Requisitos

- JDK 17 o 21.
- MySQL 8 o compatible.
- Node.js 20 o posterior y npm.

## Base de datos

Los scripts se ejecutan manualmente y en este orden:

```cmd
mysql -u root -p < Data/pastelarte_v2_schema.sql
mysql -u root -p pastelarte_v2 < Data/pastelarte_v2_catalogo_seed.sql
```

`pastelarte_v2_schema.sql` crea la base independiente `pastelarte_v2`, sus relaciones y las semillas de roles y métodos de pago. `pastelarte_v2_catalogo_seed.sql` incorpora únicamente datos maestros útiles del catálogo, normaliza las porciones y evita duplicados por su código de origen. No migra usuarios, pedidos, pagos ni personalizaciones históricas. Conviene revisar ambos scripts y respaldar cualquier base existente antes de ejecutarlos.

## Configuración del backend

Variables admitidas:

| Variable | Uso | Valor local predeterminado |
| --- | --- | --- |
| `DB_USERNAME` | Usuario MySQL | `root` |
| `DB_PASSWORD` | Contraseña MySQL | vacío |
| `JWT_SECRET` | Clave Base64 de al menos 256 bits | clave solo para desarrollo |
| `JWT_EXPIRATION_MS` | Duración del JWT | `3600000` |
| `CORS_ALLOWED_ORIGIN` | Origen permitido | `http://localhost:5173` |
| `UPLOADS_PATH` | Directorio físico de archivos | `uploads` |
| `UPLOAD_MAX_FILE_SIZE_BYTES` | Máximo por imagen | `5242880` |

No publique el secreto de desarrollo. En un despliegue real establezca `JWT_SECRET` mediante el entorno y configure credenciales MySQL propias.

Inicio en Windows:

```powershell
cd Backend
.\mvnw.cmd spring-boot:run
```

La API queda en `http://localhost:8080/api`. Hibernate usa `ddl-auto=none`: el backend no crea ni actualiza libremente el esquema MySQL.

## Frontend

```powershell
cd Fronted
npm install
npm run dev
```

La tienda queda en `http://localhost:5173`. La URL de API se centraliza en `Fronted/js/config.js`; debe cambiarse allí si el backend usa otro host. El JWT y los datos mínimos de sesión se guardan localmente, mientras el carrito usa la clave `pastelarte_carrito_v2`. Un 401 limpia la sesión pero conserva el carrito.

## Flujo funcional

1. Una persona se registra como `CLIENTE` o inicia sesión.
2. Consulta el catálogo activo, elige una porción y opcionalmente configura una personalización.
3. El carrito muestra una estimación; el backend recalcula los importes al hacer checkout.
4. El pedido se crea para el usuario autenticado con pago `EFECTIVO` o `NEQUI`.
5. NEQUI permite subir o reenviar un comprobante privado.
6. El cliente consulta su perfil y sus propios pedidos.
7. Un usuario `ADMIN` gestiona productos, porciones, pedidos y pagos desde `admin.html`.

Los roles disponibles son `CLIENTE` y `ADMIN`. El esquema los crea, pero no publica cuentas ni contraseñas. Cree la cuenta administrativa de forma controlada; el registro público siempre asigna `CLIENTE`.

## Archivos e imágenes

Se admiten JPEG, PNG y WebP hasta el máximo configurado. Los nombres físicos usan UUID y nunca se guarda Base64 o BLOB. Las imágenes de catálogo se sirven mediante una ruta pública validada; los comprobantes y referencias de personalización solo se descargan por endpoints ADMIN autenticados y asociados a sus entidades.

## Pruebas

Frontend:

```powershell
cd Fronted
npm test
npm run build
```

Backend (usa exclusivamente H2 por `@ActiveProfiles("test")`):

```powershell
cd Backend
.\mvnw.cmd clean test
```

## Limitaciones conocidas

- Vite se usa para servir la estructura multipágina heredada; la revisión visual completa se realiza en navegador.
- La carga de una nueva imagen de producto y el guardado del producto son dos solicitudes. Si la segunda falla, puede quedar un archivo sin referencia que deberá limpiarse de forma administrativa.
- No hay flujo de cambio de contraseña, recuperación de cuenta, dashboard estadístico, gestión administrativa de mensajes ni administración general de usuarios.
- El almacenamiento local es apropiado para desarrollo académico; un despliegue productivo debería usar almacenamiento persistente externo y una política de limpieza.

La validación humana pendiente está organizada en [CHECKLIST_MANUAL.md](CHECKLIST_MANUAL.md).
