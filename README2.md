# Pastelarte V2

## Ejecutar la aplicación

Primero iniciar el backend desde IntelliJ ejecutando:

`PastelarteApiApplication`

Cuando Spring Boot esté iniciado correctamente, abrir una terminal en la carpeta:

```text
Fronted

La primera vez ejecutar:
npm install

Después iniciar el frontend con:
npm run dev

Abrir en el navegador:
http://localhost:5173

Importante: ya no se debe usar Open with Live Server.
El frontend debe ejecutarse con:
npm run dev
mientras el backend permanece ejecutándose en IntelliJ.

Usuario CLIENTE
Crear una cuenta normalmente desde la página de registro.
Todos los usuarios creados desde el registro público se crean con rol: CLIENTE

Usuario ADMIN

Para probar el panel administrativo:

Registrar primero una cuenta normalmente desde Pastelarte.
Abrir MySQL Workbench.

Ejecutar:
USE pastelarte_v2;

UPDATE usuario
SET id_rol = (
    SELECT id_rol
    FROM rol
    WHERE nombre = 'ADMIN'
)
WHERE correo = 'correo@ejemplo.com';

Cambiar: correo@ejemplo.com

por el correo de la cuenta que se quiere convertir en ADMIN.
Después cerrar sesión e iniciar sesión nuevamente con esa cuenta.
El sistema mostrará automáticamente el panel administrativo.