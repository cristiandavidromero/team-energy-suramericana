# Base de datos, acceso y CMS

Guía técnica de las fases 1 a 3 de la plataforma. Para usar el panel, vea `docs/guia-cms.md`. Es un documento interno: no subir al repositorio público.

**En desarrollo se usan solo datos ficticios.** Los datos reales solo irán en producción, cuando se cumplan las condiciones de `docs/plan-plataforma.md`.

## Usar el panel en este computador

1. En una terminal, encienda la base y deje esa ventana abierta:

   ```powershell
   npm run db:local
   ```

   La primera vez crea la base, aplica las migraciones y guarda claves al azar en `.env.development.local`. La base solo acepta conexiones desde este computador.

2. En otra terminal, inicie el sitio con `npm run dev`. Si ya estaba abierto antes de crear las claves, reinícielo.

3. Solo la primera vez, cree la invitación del primer administrador:

   ```powershell
   npm run admin:invitar -- correo@ejemplo.com "Nombre Apellido"
   ```

4. Abra el enlace, cree la contraseña, ingrese en `http://localhost:3000/acceso` y active la verificación en dos pasos. **Guarde los códigos de recuperación.**

5. Invite a un segundo administrador desde `/admin/usuarios`.

El primer administrador también recibe los roles Editor, Publicador y Gestor de proyectos, porque nadie puede cambiar sus propios roles.

**En desarrollo no se envían correos de acceso.** Las invitaciones y los enlaces para cambiar contraseñas se guardan en `.local/correos`. Abra el archivo más reciente y use el enlace. Borre los archivos cuando no los necesite.

Git ignora `.local` y `.env.development.local`. No los comparta: tienen claves y enlaces de acceso.

## Comandos

| Comando | Para qué sirve |
| --- | --- |
| `npm run db:local` | Enciende la base local y aplica las migraciones pendientes |
| `npm run db:generate` | Crea el SQL después de cambiar `db/schema.ts` |
| `npm run db:migrate` | Aplica las migraciones a la base configurada |
| `npm run admin:invitar` | Invita al primer administrador; no funciona si ya hay uno |
| `npm run db:limpiar` | Borra los datos vencidos (en producción lo hace Vercel cada día) |
| `npm run db:copia` | Copia cifrada de la base en `.local/copias` (necesita `BACKUP_KEY`) |
| `npm run db:restaurar -- archivo` | Restaura una copia en `RESTORE_DATABASE_URL`, que debe estar vacía |
| `npm run cms:importar` | Pasa el contenido de `content/` al CMS. Es todo o nada y comprueba que quede igual al sitio. Al repetirlo, no duplica ni cambia lo que ya existe |
| `npm test` | Prueba la seguridad con un PostgreSQL temporal que se borra al terminar |

**Antes de migrar una base que no sea local, revise el nombre del servidor que muestra el comando y haga una copia.** Los comandos leen primero las variables ya definidas y después `.env.development.local`.

## Pasar a Neon (desarrollo)

1. Cree un proyecto de Neon **solo para desarrollo**, con PostgreSQL 17.
2. En `.env.development.local`, cambie estas variables. No las envíe por chat:
   - `DATABASE_MIGRATION_URL`: conexión **directa** del dueño, sin `-pooler`.
   - `DATABASE_URL`: conexión **con pooler**, el usuario `team_energy_app` y una contraseña nueva, larga y creada al azar. Si tiene símbolos, codifíquelos para URL.
   - Las dos deben usar `sslmode=verify-full` y la misma base.
3. Ejecute `npm run db:migrate` y después `npm run cms:importar`. El primero crea `team_energy_app` o cambia su contraseña por la de `DATABASE_URL`, y después aplica las migraciones.
4. Reinicie el sitio. Con Neon ya no necesita `npm run db:local`.

Esta configuración **todavía no se ha probado con Neon**. Producción usará otro proyecto y otras claves. La aplicación publicada **no debe tener** `DATABASE_MIGRATION_URL`.

## Variables

| Variable | Uso |
| --- | --- |
| `DATABASE_URL` | Conexión de la aplicación con el usuario limitado |
| `DATABASE_MIGRATION_URL` | Conexión del dueño; solo para migraciones |
| `BETTER_AUTH_SECRET` | Al menos 32 caracteres al azar. **Si cambia, se cierran las sesiones y dejan de funcionar los segundos factores** |
| `BETTER_AUTH_URL` | Dirección exacta del sitio. En producción debe usar `https://` |
| `CMS_CONTENT` | Con `1`, **todo** el contenido sale de la base; **si la base falla, no se usan los archivos**, que pueden estar desactualizados. Sin `1`, sale de `content/`. Importe el contenido antes de activarlo y compile de nuevo después de cambiarlo |
| `AUTH_FROM_EMAIL` | Remitente de los correos de acceso, de un dominio verificado en Resend. Solo producción |

Si faltan `DATABASE_URL`, `BETTER_AUTH_SECRET` o `BETTER_AUTH_URL`, el panel no está disponible. El sitio público sigue funcionando, pero con `CMS_CONTENT=1` también necesita la base.

## Cómo está organizado

- **Tablas:** `db/schema.ts`. El SQL está en `drizzle/`. **Nunca cambie una migración que ya se aplicó; cree otra.**
- **Permisos de la base:** `drizzle/0001_permisos.sql`. Una tabla nueva no tiene permisos hasta agregarlos en otra migración. También hay que actualizar la prueba "todas las tablas tienen permisos revisados".
- **Roles:** `lib/roles.ts`.
- **Servicios:** `lib/server/`. Cada uno empieza con `authorize`, que lee la sesión, la cuenta y los roles en la base. Las páginas, las Server Actions y la API usan los mismos servicios.
- **Better Auth:** `lib/server/auth.ts`. Las tablas se escribieron a partir del código de la versión 1.7.29. **Antes de actualizarlo**, revise sus cambios, las columnas y los controles propios, y ejecute las pruebas.
- **API:** `app/api/v1/`. Tiene `GET /me`, `GET /audit?before=`, `POST /media` (foto o video del sitio), `GET /files/[id]` (archivo privado) y `POST /projects/[projectId]/records/[recordId]/files` (versión nueva, campo `archivo`). Usa la misma cookie de sesión.

## CMS

- **Tipos:** `lib/cms/type-names.ts`. Las **secciones fijas** (`singleTypes`) existen una sola vez: se crean al importar y no se pueden duplicar, ocultar ni ordenar.
- **Campos:** `lib/cms/page-fields.ts` y `lib/cms/collection-fields.ts`. De cada definición salen la validación, el formulario (`content-fields.tsx`), los archivos que usa y los datos para el sitio. Los proyectos tienen su propio esquema y editor (`lib/cms/project-data.ts`).
- **Datos privados:** los campos con `private: true` se vacían en `toPublic`, la **única salida** hacia el sitio y la vista previa. No envíe al sitio datos de una revisión sin pasar por esa función. El equipo con `contenido.ver` sí puede verlos en el panel.
- **Cambios de estructura:** si cambia los campos de un tipo, suba su versión y convierta las revisiones anteriores en `readRevisionData`. **Aunque solo agregue un campo**, las revisiones guardadas ya no tendrán la estructura esperada y el sitio fallará. Todos los tipos con campos comparten `FIELD_SCHEMA_VERSION`: al subirla, hay que convertir las revisiones de todos.
- **Textos con formato:** `lib/cms/markdown.ts`. Las fotos se guardan como `foto:código` y cuentan como archivos en uso. El sitio solo muestra las que `resolveMarkdown` encontró en la biblioteca. Con el CMS, una imagen inválida se omite y queda en los registros; con los archivos, detiene la compilación.
- **Versiones:** cada guardado crea una revisión que no se puede cambiar ni borrar. Solo se publica la revisión exacta que se envió a revisión. Al guardar, se comprueba que nadie haya guardado otra antes.
- **Sitio:** `lib/server/site-content.ts` (secciones, caché y direcciones anteriores), `site-collections.ts` (colecciones) y `public-projects.ts` (proyectos). Cada tipo tiene su etiqueta de caché, `contentTag(tipo)`. Publicar, ocultar, mostrar u ordenar la actualiza con `updateTag`.
- **Vista previa:** `/vista-previa/[type]/[id]/[revision]` usa las mismas vistas del sitio (`components/cms/content-preview.tsx`). Exige sesión y permiso, no se guarda en caché y está bloqueada para buscadores. **Las vistas deben aceptar borradores incompletos**, por ejemplo, sin fotos o fechas.
- **Editor:** `components/cms/`. `entry-workspace.tsx` tiene las protecciones contra la pérdida de texto, para los proyectos y los demás contenidos. Las Server Actions se llaman con `runAction`, para que una falla de conexión no cierre la página ni borre lo escrito.
- **Correo de los formularios:** depende de `CONTACT_TO_EMAIL` y, si falta, de `site.formsEmail`. El correo público del CMS no lo cambia.
- **Archivos:** `lib/server/media.ts`. Los logos se preparan en el navegador con `logoToPng`, que exige fondo transparente. Las fotos se vuelven a crear en WebP, sin datos ocultos. `lib/cms/mp4.ts` revisa los videos. Se guardan con su huella como nombre: con `PUBLIC_BLOB_READ_WRITE_TOKEN`, en Vercel Blob público (`medios/<huella>.webp|mp4`, caché de un año); sin ella, solo en desarrollo, en `.local/media`, públicos en `/medios/`. Con Blob, los videos se suben directo a `cuarentena/medios/` (`/api/v1/media/upload`) y `/api/v1/media` los saca de allí con `video_ruta`, los revisa y los guarda. `next.config.ts` solo deja optimizar fotos de ese almacén (la dirección sale de la clave). Nunca se lee `BLOB_READ_WRITE_TOKEN`, para no confundir los dos almacenes.

### Caché de las rutas con `[slug]`

Next crea una plantilla general para cada ruta como `/proyectos/[slug]` y guarda en ella datos con caché. Al probar la versión compilada, esto causó dos errores:

1. Después de ocultar un proyecto, el primer visitante todavía recibía la ficha, porque la plantilla no tenía la etiqueta de esos datos. Por eso, en las rutas con `[slug]`, la página lee **todos** los datos antes de esperar la dirección y los pasa a la ficha. La ficha no debe leer datos con caché por su cuenta; la única excepción es `getRedirect`, que solo se usa si no encuentra el contenido. En los cursos, esto incluye la fecha de hoy.
2. Al volver a crear la plantilla, `usePathname()` fuera de `<Suspense>` causaba un error 500 en todas las fichas. Por eso `NavLinks` lo usa dentro de `<Suspense>`. Haga lo mismo con cualquier componente que lea la dirección en el navegador.

**El servidor de desarrollo, las pruebas y la compilación no detectan estos errores.** Después de cambiar la caché o estas páginas, pruebe con `next build` y `next start`: oculte un proyecto y revise la **primera** respuesta de su ficha y la de otra ficha. Después muéstrelo y revise de nuevo. Pruebe también un cambio en **Datos de la empresa**: debe verse en la primera respuesta de todas las páginas.

### Imagen al compartir

`openGraph` está en `app/layout.tsx`, junto a `opengraph-image.png`. Si otro layout lo declara, sus páginas pierden la imagen. Una página sí puede usar otra imagen, como hacen los productos y las noticias con foto.

### Direcciones anteriores

La página empieza a enviarse antes de buscar la dirección, así que Next no puede responder con un código 308. Responde 200 y lleva de inmediato a la dirección nueva. Por la misma razón, un proyecto que no existe puede responder 200 en la primera visita, con el contenido de «no encontrada» y `noindex`. Para usar siempre los códigos 308 y 404, habría que buscar la dirección antes de iniciar la respuesta.

## Portal de clientes

Manual del equipo: `docs/guia-portal.md`.

- **Tablas:** `organization`, `organization_member`, `client_project`, `project_assignment`, `project_stage`, `project_record`, `project_file` y `project_file_access` (migraciones 0005 y 0006). No tienen relación con los proyectos públicos del CMS.
- **Las dos únicas puertas** a los datos de un proyecto están en `lib/server/private-projects.ts`:
  - `authorizeManager`: rol Gestor de proyectos **y** asignación al proyecto.
  - `authorizeClient`: miembro de la empresa, empresa sin suspender y proyecto visible.

  Todo servicio del portal empieza con una de ellas y busca los registros y archivos **dentro** del proyecto autorizado. Sin acceso, la respuesta es la misma que si el dato no existiera (`no_encontrado`).
- **Administración de empresas** (`lib/server/organizations.ts`): permiso `clientes.gestionar` y el mismo turno que los cambios de usuarios. **No lee datos de los proyectos.**
- **Lo que ve el cliente** sale solo de `buildClientView`, que también usa la vista previa del gestor. Filtra el proyecto, los registros (visibles y sin archivar), los archivos (visibles y revisados) y las etapas (solo si el cronograma es visible).
- **La base también lo exige:** las llaves compuestas (`project_id` + id) impiden mezclar registros, etapas o archivos de dos proyectos. Los permisos de UPDATE son por columna, así que la aplicación no puede cambiar el dueño de nada. `project_file_access` solo admite agregar.
- **Datos:** usan el motor de campos del CMS (`lib/portal/record-types.ts`) con `PORTAL_SCHEMA_VERSION`. **Si cambia los campos, súbala y convierta los datos guardados** en `checkVersion` (`private-projects.ts`).
- **Avance:** `lib/portal/schedule.ts`. Es la suma de peso × avance, redondeada hacia abajo, y solo existe si los pesos suman 100 %. Nadie lo escribe a mano.
- **Archivos privados** (`lib/server/project-files.ts` y `private-storage.ts`):
  - Se guardan en `.local/privado` con un nombre al azar. **Están desactivados en producción** hasta crear el almacén privado de Vercel Blob (necesita su autorización).
  - Se decide por el contenido real, no por el nombre. Las fotos se vuelven a crear en JPG sin datos ocultos. Los PDF pasan por `checkPdf` (`lib/portal/pdf.ts`), que rechaza JavaScript, archivos adjuntos, formularios XFA y contraseñas. **No es un antivirus (D11).**
  - Cada versión entra en `cuarentena` y después pasa a `disponible` o `rechazado` (se borra el archivo). Nadie puede abrir una versión en cuarentena.
  - `openProjectFile` comprueba el acceso, abre el archivo y registra la entrega en la misma transacción.
  - Los encabezados de `/api/v1/files` están en `next.config.ts` (`sandbox`). **Un encabezado de la configuración reemplaza el mismo encabezado de la ruta**, así que no los mueva a la ruta.
- **Segundo factor:** obligatorio para el equipo y opcional para los clientes. Quien tiene un rol del equipo nunca entra solo con la contraseña, aunque también sea cliente. Si un cliente lo activa, se le pide en cada ingreso.
- **Páginas:** `/mi-team-energy` usa `requirePortalPage` e `instant = false` en cada página, igual que el panel.
- **Pruebas:** `tests/portal.test.ts` (dos empresas, gestores asignados y sin asignar, direcciones cambiadas, enlaces directos, cuarentena, versiones y permisos de la base).

## Pagos y soporte

- **Pagos** (`lib/server/payments.ts`, permiso `pagos.gestionar`, rol Finanzas):
  - `payment_entry` solo admite leer y agregar (permisos y *trigger*). Un error se corrige con `reversePaymentEntry`, que agrega el mismo valor con signo contrario. La base exige que la anulación sea del mismo proyecto y que cada movimiento se anule una sola vez.
  - Valores en pesos enteros. Saldo = valor acordado + ajustes − pagos (`lib/portal/payments.ts`). Solo un ajuste o una anulación pueden ser negativos.
  - El cliente los ve solo si `client_project.payments_visible_at` tiene fecha **y** `organization_member.can_see_payments` es verdadero para esa persona. Sin eso, la respuesta es la misma que si no existieran.
  - Finanzas no ve documentos ni casos; el gestor no ve pagos.
- **Soporte** (`lib/server/support.ts`, permiso `soporte.atender`, rol Soporte):
  - `support_case` no puede cambiar de proyecto ni de autor. `support_event` (mensajes, notas internas y cambios) solo admite agregar.
  - El cliente crea casos en sus proyectos visibles y ve solo mensajes y cambios de estado; nunca notas internas ni nombres del equipo.
  - Límites por persona: 10 casos y 60 mensajes al día.
  - Los cambios de estado, prioridad y asignación usan la versión del caso, para no pisar el cambio de otra persona.
- **Avisos** (`lib/server/notify.ts`): solo dicen que hay algo nuevo y llevan un enlace. Nunca incluyen el texto del caso. Si un envío falla, la acción ya quedó guardada. En desarrollo quedan en `.local/correos`.
- **Mantenimiento** es otro tipo de registro (`mantenimiento`), con las reglas de la fase 4.

## Referidos

Manual del equipo: `docs/guia-referidos.md`.

- **Servicios:** `lib/server/referrals.ts` (programa, solicitudes, prospectos y condiciones) y `lib/server/commissions.ts` (comisiones). Reglas sin base de datos: `lib/referrals/rules.ts`.
- **Programa abierto** (`isOpen`): hay una versión vigente y, si es ficticia, solo en desarrollo; si es real, solo con `REFERRALS_ENABLED=1`. Sin eso, `/referidos` responde "no encontrada" y no se reciben solicitudes ni recomendaciones.
- **Referidor:** rol `referidor`, permiso `referidos.entrar` y `Access.referrals`, con la misma regla de segundo factor que los clientes. Su código (`referrer.code`) solo identifica sus recomendaciones; nunca sirve para entrar.
- **Duplicados:** índice único parcial sobre `referral_lead.document` para los activos que no son duplicados, más `pg_advisory_xact_lock(730004, hashtext(documento))` al registrar. El segundo registro queda en revisión con `duplicate_of`.
- **Comisiones:** `referral_commission_people` y `referral_commission_steps` (restricciones de la base) exigen tres personas distintas y distintas del referidor, y que cada estado tenga sus datos. El porcentaje y la versión no se pueden cambiar (permisos por columna).
- **Solo agregar:** `referral_acceptance`, `referral_lead_event`, `referral_commission_event` y `referral_commission_adjustment`. El contenido de `referral_terms` tampoco cambia: solo su estado.
- **Turnos:** 730004 (identificación de un prospecto) y 730005 (publicar condiciones).

## Monitoreo

- **Servicios:** `lib/server/monitoring.ts`. Reglas sin base de datos: `lib/monitoring/csv.ts` (lectura de archivos) y `lib/monitoring/series.ts` (días, meses y totales).
- **Acceso:** el gestor asignado (`authorizeManager`) carga y muestra; el cliente (`authorizeClient`) ve solo las fuentes visibles. La vista previa del gestor usa el mismo armado.
- **Sin duplicados:** la llave de `monitoring_reading` es fuente + día. Cada carga bloquea su fuente, así que dos cargas a la vez pasan de una en una. Las lecturas no se borran; solo se reemplazan con otra carga marcada como «Reemplazar». `monitoring_import` solo admite agregar.
- **Energía en Wh enteros.** El máximo de un día es la potencia del proyecto × 24 h; sin potencia, un tope amplio.
- **Fechas:** días de Colombia (`todayInBogota`). La gráfica llega hasta ayer, porque hoy no ha terminado.
- **Pendiente (D15):** conectores por fabricante. Cada uno debe guardar sus lecturas en las mismas tablas, con la misma llave, y sus credenciales fuera del código.

## Producción

Pasos, variables y vuelta atrás: `docs/salida-produccion.md`.

- **Archivos privados** (`lib/server/private-storage.ts`): con `PRIVATE_BLOB_READ_WRITE_TOKEN` van a Vercel Blob privado (`privado/<uuid>`); sin ella, solo en desarrollo, a `.local/privado`. Cada archivo guarda dónde está (`project_file.storage`).
- **Subida directa:** `/upload` entrega un permiso de 10 minutos para `cuarentena/<proyecto>/<registro>/`; `/files` con JSON saca el archivo de la cuarentena (siempre lo borra de allí), lo revisa como cualquier otro y lo guarda.
- **Limpieza** (`lib/server/maintenance.ts`): sesiones vencidas hace más de un día, verificaciones y contadores vencidos, archivos en cuarentena por más de una hora (se rechazan) y subidas abandonadas de los dos almacenes.
- **Copias** (`lib/server/backup.ts`): todas las tablas en JSON, comprimidas y cifradas con AES-256-GCM. La restauración exige una base vacía con las mismas migraciones; ordena las tablas por sus referencias, rompe los ciclos con las columnas que pueden quedar vacías (por ejemplo, la revisión publicada de un contenido) y ajusta los contadores automáticos.
- **Copia de los archivos** (`lib/server/files-backup.ts`, `npm run archivos:copia` y `archivos:restaurar`): los privados `disponible` van cifrados uno por uno; las fotos y videos públicos, tal cual. Se compara la huella de la base antes de copiar y antes de restaurar. Para saber si un archivo público existe se pregunta al almacén (`head`), no a la red de distribución.
- **Alertas** (`lib/server/alerts.ts`): `raiseAlert` registra en la auditoría, en la consola y avisa a los administradores (máximo un correo por hora por tipo; nunca interrumpe la solicitud). Los controles de permiso marcan sus errores con `deniedUserId` (`authorize*`, `authorizeManager`, `authorizeClient`) y los cuentan `handleApiResponse`, `toActionResult` y `undefinedIfMissing`, **fuera de la transacción**: contarlos dentro esperaría otra conexión del *pool* (máximo 5). Si agrega un control de acceso, márquelo igual.

## Reglas de seguridad

- **Acceso:** no hay registro público. `/api/auth` solo permite las rutas de `allowedAuthRoutes` y las solicitudes que vienen de `BETTER_AUTH_URL`.
- **Segundo factor:** se pide en cada ingreso. Cada sesión guarda si lo usó; sin esa marca no entra al panel. Al activarlo, se cierran las sesiones que solo usaron la contraseña.
- **Sesiones:** duran máximo 12 horas. Los bloqueos y los cambios de roles tienen efecto inmediato.
- **Código del segundo factor:** se pide solo al ingresar (pedido del usuario, 2 de diciembre de 2026). Ninguna acción del panel vuelve a pedirlo; `authorize` ya no tiene la opción `confirmed`. `confirmIdentity` (lib/server/own-account.ts) queda sin uso en el panel. Nadie puede cambiar su propio acceso. Los cambios se hacen de uno en uno para que siempre quede un administrador activo.
- **Invitaciones:** vencen en 72 horas y sirven una sola vez. La base solo guarda el hash del código, que va después de `#` para que no llegue al servidor al abrir la página.
- **CMS:** el editor no puede publicar y el publicador no puede editar, salvo que una persona tenga los dos roles. El servidor comprueba el permiso en cada cambio.
- **Borrado:** las tablas que solo agregan registros (versiones del CMS, descargas, soporte, generación) solo dejan borrar a las funciones `delete_client_project`, `delete_organization` y `delete_content_entry` (`drizzle/0015_permisos_borrar.sql`): corren como dueñas y marcan la transacción con `team_energy.borrado`. Un proyecto con pagos no se borra. Las cuentas no se borran: `deleteUser` quita correo, contraseña, sesiones, roles, empresas y asignaciones y marca `deleted_at`, porque la auditoría y el historial las usan. La auditoría nunca se borra.
- **Auditoría:** la aplicación solo puede leer y agregar. También registra los cambios de proyectos y archivos. Un *trigger* también bloquea los cambios accidentales del dueño. El dueño podría quitar ese *trigger*, así que su clave debe protegerse y las copias externas siguen siendo necesarias.
- **Límites:** hay límites por IP y por cuenta. Los de los formularios están en la base; si falla, usan la memoria del servidor para no perder solicitudes. El ingreso no tiene ese respaldo: si la base falla, no se puede entrar.

### Restablecer la verificación de otra persona

**Primero llame a la persona a un número conocido** y compruebe que hizo la solicitud. Al restablecerla, quien tenga la contraseña podrá activar un segundo factor nuevo. Si sospecha que alguien la conoce, bloquee la cuenta. Antes de reactivarla, la persona debe recuperar el control de su correo y cambiar la contraseña. Por ahora, una cuenta bloqueada no recibe el enlace para cambiarla, así que este caso necesita apoyo técnico.

## Datos personales que se guardan

- Nombre, correo, roles y fechas de las cuentas e invitaciones.
- Dirección IP y navegador de cada sesión. El límite de ingreso de Better Auth también guarda la IP.
- Acciones en la auditoría. El correo aparece al crear una invitación.
- Portal: empresas, quién pertenece a cada una, los datos y archivos de los proyectos, y quién abrió cada archivo y cuándo. La auditoría del portal guarda identificadores, no los datos del cliente.

Los límites propios guardan un código (HMAC) en lugar de la IP o el correo. **Pendiente:** definir cuánto se conserva cada dato y crear una limpieza automática de sesiones vencidas, verificaciones y límites de ingreso.

## Pendiente antes de usar datos reales

- Probar Neon, incluidos el usuario limitado, el pooler y las migraciones.
- Usar un plan comercial de Vercel, un dominio verificado para los correos y claves propias de producción.
- Definir cómo eliminar datos personales del historial, que no se puede borrar, cuando una persona lo pida.
- Definir cómo retirar del almacén público un archivo que se suba por error: archivarlo no lo quita de su enlace.
- Probar `CMS_CONTENT=1` en Vercel, sobre todo al ocultar y mostrar un proyecto: su caché puede funcionar distinto a la de este computador.
- Probar los correos reales de invitación y cambio de contraseña.
- Definir la política de datos, los tiempos de conservación y las copias externas. También hay que ensayar una restauración.
- Hacer la revisión de seguridad independiente del plan.
- Portal: elegir el antivirus (D11) y definir cuánto se conservan los archivos y el registro de descargas.
