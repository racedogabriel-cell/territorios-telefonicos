# Backend — Territorios telefónicos

Lógica de reservas, rotación, historial y PIN en Google Apps Script. La PWA llama a esta API.

La fecha y la hora las define el servidor. El navegador no puede reservar, vencer ni elegir el orden de los números.

## Archivos

| Archivo | Rol |
| --- | --- |
| `Config.gs` | Hojas, columnas, estados y parámetros |
| `Utilidades.gs` | Validación, fechas y plan de inicialización |
| `Elegibilidad.gs` | Exclusiones y orden de asignación |
| `Servicios.gs` | Solicitud, estados, vencimiento y cierre |
| `Autorizacion.gs` | PIN y tokens de dispositivo |
| `RepositorioSheets.gs` | Lectura y escritura de la hoja |
| `Api.gs` | Funciones públicas y Web App |
| `Pruebas.gs` | Pruebas de lógica y diagnóstico |
| `appsscript.json` | Zona horaria y runtime V8 |

## Hojas

### Telefonos

`IdTelefono`, `Telefono`, `FechaAlta`, `UltimaAccion`, `UltimoEstado`, `IdSolicitudActiva`, `IdDispositivoReserva`, `FechaVencimientoReserva`, `EstadoReserva`

El administrador pega números solo en `Telefono`, desde la fila 2. El resto lo escribe Apps Script. `EstadoReserva` es `Libre` o `Reservado`.

### Solicitudes

`IdSolicitud`, `IdDispositivo`, `NombreUsuario`, `FechaSolicitud`, `FechaVencimiento`, `EstadoSolicitud`, `CantidadSolicitada`, `CantidadAsignada`, `FechaFinalizacion`

`EstadoSolicitud`: `Activa`, `Finalizada` o `Vencida`.

### Historial

`IdRegistro`, `IdTelefono`, `Telefono`, `IdSolicitud`, `IdDispositivo`, `NombreUsuario`, `EstadoAnterior`, `EstadoNuevo`, `FechaHora`

Cada cambio agrega una fila. No se reescriben filas anteriores.

### Configuracion

`Clave`, `Valor`

| Clave | Valor inicial |
| --- | --- |
| CantidadPorSolicitud | 10 |
| DuracionReservaMinutos | 180 |
| ExclusionNoCorrespondeDias | 360 |
| ExclusionNoLlamarDias | 360 |
| ExclusionAtendioDias | 90 |
| ExclusionRevisitaDias | 180 |
| PINAcceso | vacío |

Si un valor numérico se sale de rango, el servidor vuelve al valor inicial. La reserva no puede durar más de 180 minutos. `PINAcceso` no tiene valor inicial: hay que escribirlo. Sin un PIN de 4 a 32 caracteres, sin espacios, nadie entra.

## Reglas

Un teléfono no se asigna si en su historial hay, dentro de la ventana:

- `No corresponde` o `No llamar`: 360 días
- `Revisita`: 180 días
- `Atendió`: 90 días

`No atendió` y `Sin llamar` no excluyen. Cada regla se mira por separado, sobre todo el historial del teléfono.

Después se descartan los reservados. El orden es: primero los que nunca tuvieron acción (los incorporados antes van antes) y después la última acción más antigua. No hay azar. Se toman los primeros 10. Si no hay 10, no se reserva ninguno.

`Sin llamar` sigue pendiente y no suma progreso. Se puede volver a ese estado. Cada cambio exige que el dispositivo sea el dueño de una reserva activa y no vencida.

Al finalizar, la solicitud queda `Finalizada` y los teléfonos vuelven a `Libre`. Si pasan 180 minutos, queda `Vencida` y también se liberan. El historial no se borra. El vencimiento se revisa en cada operación, no depende de un trigger.

## Cómo crear el proyecto

1. Creá una hoja de cálculo vacía en Google Sheets. El nombre puede ser `Territorios telefónicos`.
2. En esa hoja: **Extensiones → Apps Script**.
3. Borrá el `Código.gs` de ejemplo.
4. Creá un archivo por cada `.gs` de esta carpeta y pegá el contenido. Los nombres tienen que coincidir (`Config`, `Utilidades`, `Elegibilidad`, `Servicios`, `Autorizacion`, `RepositorioSheets`, `Api`, `Pruebas`).
5. Reemplazá el contenido de `appsscript.json` (engranaje **Configuración del proyecto**) por el de esta carpeta. La zona horaria es `America/Argentina/Buenos_Aires`.
6. Guardá el proyecto.

Con [clasp](https://github.com/google/clasp) también se puede subir la carpeta `apps-script`. Copiá `.clasp.json.example` a `.clasp.json`, poné el Script ID y ejecutá `clasp push`. No hace falta clasp para la primera puesta en marcha.

## Cómo vincular la hoja

El script queda atado a la hoja si lo creaste desde **Extensiones → Apps Script**.

La Web App no tiene una hoja “activa”, así que necesita el ID:

1. El ID es la parte de la URL entre `/d/` y `/edit`.
2. En el editor, elegí la función `inicializarSistema` y ejecutala. La primera vez va a pedir permiso para ver y editar hojas de cálculo. Aceptá.
3. Esa ejecución guarda el ID en las propiedades del script.
4. Si más adelante cambia la hoja, ejecutá `configurarSpreadsheetId` con el ID nuevo.

También podés fijarlo a mano: **Configuración del proyecto → Propiedades de la secuencia de comandos → Agregar propiedad**. Clave: `SPREADSHEET_ID`. Valor: el ID de la hoja.

## Cómo inicializar

1. Recargá la hoja de cálculo.
2. Menú **Territorios telefónicos → Inicializar sistema**.
3. Se crean las hojas (`Telefonos`, `Solicitudes`, `Historial`, `Configuracion`, `Autorizaciones`), los encabezados y los parámetros. Si ya existen, no se borran ni se duplican. `PINAcceso` se agrega vacío.
4. En `Telefonos`, columna `Telefono`, pegá los números desde la fila 2. No completes a mano las columnas de reserva.
5. La columna `Telefono` queda como texto. Pegá después de inicializar, así no se pierden ceros a la izquierda.
6. Opcional: **Sincronizar teléfonos** asigna `IdTelefono` antes de la primera solicitud. Si no lo hacés, se asignan en la primera operación.
7. **Revisar estructura** confirma hojas, encabezados y parámetros sin modificar datos.

No se cargan teléfonos de ejemplo.

## Cómo desplegar la Web App

El código nuevo no entra solo en la URL que ya está publicada. Hay que actualizar esa implementación:

1. En Apps Script: **Implementar → Administrar implementaciones → lápiz → Versión: Nueva versión → Implementar**. La URL `/exec` se mantiene.
2. Si en cambio creás **Nueva implementación**, la URL cambia y hay que actualizar `URL_BACKEND` en `src/services/sheets.ts`.

La primera vez, si todavía no hay Web App:

1. En Apps Script: **Implementar → Nueva implementación**.
2. Tipo: **Aplicación web**.
3. Ejecutar como: **Yo**.
4. Quién tiene acceso: **Cualquier persona**.
5. Implementar y copiar la URL que termina en `/exec`.

La PWA usa la URL actual, definida en `src/services/sheets.ts`.

`doGet` responde `{ "ok": true, "data": { "servicio": "territorios-telefonicos", "listo": true } }` y sirve para comprobar el despliegue. No devuelve teléfonos.

## Qué va a llamar el frontend

`POST` a la URL `/exec`, con cuerpo JSON y `Content-Type: text/plain;charset=utf-8` (así el navegador no manda una preflight que Apps Script no resuelve). `redirect: 'follow'`.

```json
{ "accion": "consultarAcceso" }
```

```json
{ "accion": "autorizarAcceso", "idDispositivo": "device-aaa", "pin": "el-pin" }
```

```json
{ "accion": "solicitarNumeros", "idDispositivo": "device-aaa", "nombreUsuario": "María López", "token": "..." }
```

```json
{ "accion": "registrarEstado", "idDispositivo": "device-aaa", "idTelefono": "TEL-...", "estado": "Atendió", "token": "..." }
```

```json
{ "accion": "finalizarGestion", "idDispositivo": "device-aaa", "token": "..." }
```

```json
{ "accion": "obtenerGestionActiva", "idDispositivo": "device-aaa", "token": "..." }
```

`idDispositivo` es un identificador estable de 8 a 128 caracteres (`A-Z`, `a-z`, `0-9`, `_`, `-`). La PWA lo genera una vez y lo guarda en el dispositivo. No es una contraseña. El token lo entrega el servidor después del PIN y también queda en el dispositivo. El PIN no se guarda.

Estados válidos: `Sin llamar`, `Atendió`, `No atendió`, `No corresponde`, `No llamar`, `Revisita`.

La respuesta exitosa de una gestión trae `solicitud`, `telefonos` y `progreso`. `progreso.gestionados` no cuenta vacíos ni `Sin llamar`. Las fechas van en ISO. No se envían fechas desde el cliente: si vienen, se ignoran.

`inicializarSistema`, `sincronizarTelefonos` y `limpiarReservasVencidas` no están en la Web App. El vencimiento igual se aplica dentro de las acciones protegidas.

## Seguridad

Quien tenga la URL `/exec` puede intentar el PIN. La URL y el PIN son el acceso: no publiques ninguna de las dos. El script se ejecuta con la cuenta que lo desplegó. El nombre del usuario no autoriza nada. Cambiar `PINAcceso` invalida los tokens ya emitidos.

Un dispositivo no puede cambiar la reserva de otro ni pedir un segundo bloque mientras el suyo siga activo. No se modifica un teléfono sin reserva vigente.

## PIN de acceso

En `Configuracion`, clave `PINAcceso`. El valor lo escribe quien administra la hoja. No va en el código ni en el teléfono.

1. Ejecutá de nuevo `inicializarSistema`. Agrega la clave vacía y la hoja `Autorizaciones` si faltan. No borra teléfonos.
2. En la fila `PINAcceso`, columna `Valor`, escribí un PIN de 4 a 32 caracteres, sin espacios. Si empieza con cero, la celda tiene que estar como texto (la inicialización deja la columna `Valor` en texto).
3. Publicá una **implementación nueva** de la Web App. La URL puede ser la misma si actualizás la implementación existente a una versión nueva.
4. Abrí la PWA. Si el PIN no está, la app lo dice y no deja entrar.
5. Con el PIN correcto, el servidor devuelve un token. El teléfono guarda ese token, no el PIN.
6. Para cambiar el PIN, editá la celda y volvé a entrar. Los tokens anteriores dejan de servir.

La hoja `Autorizaciones` guarda el dispositivo, un hash del token y una huella del PIN. No guarda el PIN ni el token en claro.

## Pruebas

Lógica, sin Google y sin teléfonos reales:

```bash
npm run test:backend
```

En el editor de Apps Script, `ejecutarPruebasLogica` corre las mismas comprobaciones.

`ejecutarDiagnosticoIntegracion` crea **otra** hoja, con números `TEST-`, y no cambia `SPREADSHEET_ID`. Al terminar, borrá esa hoja de Drive. No la uses para números reales.
