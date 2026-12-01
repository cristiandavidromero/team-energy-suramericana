# Base de datos, acceso y CMS

Guía técnica de las fases 1 y 2 de la plataforma. Para usar el panel, vea `docs/guia-cms.md`. Es un documento interno: no subir al repositorio público.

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

El primer administrador también recibe los roles Editor y Publicador, porque nadie puede cambiar sus propios roles.

**En desarrollo no se envían correos de acceso.** Las invitaciones y los enlaces para cambiar contraseñas se guardan en `.local/correos`. Abra el archivo más reciente y use el enlace. Borre los archivos cuando no los necesite.

Git ignora `.local` y `.env.development.local`. No los comparta: tienen claves y enlaces de acceso.

## Comandos

| Comando | Para qué sirve |
| --- | --- |
| `npm run db:local` | Enciende la base local y aplica las migraciones pendientes |
| `npm run db:generate` | Crea el SQL después de cambiar `db/schema.ts` |
| `npm run db:migrate` | Aplica las migraciones a la base configurada |
| `npm run admin:invitar` | Invita al primer administrador; no funciona si ya hay uno |
| `npm run cms:importar` | Pasa los proyectos de `content/projects.ts` al CMS. Es todo o nada. Al repetirlo, no duplica ni cambia los que ya existen |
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
| `CMS_PROJECTS` | Con `1`, los proyectos salen de la base; **si la base falla, no se usan los archivos**, que pueden estar desactualizados. Sin `1`, salen de `content/projects.ts`. Importe los proyectos antes de activarlo y compile de nuevo después de cambiarlo |
| `AUTH_FROM_EMAIL` | Remitente de los correos de acceso, de un dominio verificado en Resend. Solo producción |

Si faltan `DATABASE_URL`, `BETTER_AUTH_SECRET` o `BETTER_AUTH_URL`, el panel no está disponible. El sitio público sigue funcionando, pero con `CMS_PROJECTS=1` también necesita la base.

## Cómo está organizado

- **Tablas:** `db/schema.ts`. El SQL está en `drizzle/`. **Nunca cambie una migración que ya se aplicó; cree otra.**
- **Permisos de la base:** `drizzle/0001_permisos.sql`. Una tabla nueva no tiene permisos hasta agregarlos en otra migración. También hay que actualizar la prueba "todas las tablas tienen permisos revisados".
- **Roles:** `lib/roles.ts`.
- **Servicios:** `lib/server/`. Cada uno empieza con `authorize`, que lee la sesión, la cuenta y los roles en la base. Las páginas, las Server Actions y la API usan los mismos servicios.
- **Better Auth:** `lib/server/auth.ts`. Las tablas se escribieron a partir del código de la versión 1.7.29. **Antes de actualizarlo**, revise sus cambios, las columnas y los controles propios, y ejecute las pruebas.
- **API:** `app/api/v1/`. Tiene `GET /me`, `GET /audit?before=` y `POST /media`, que sube una foto o un video. Usa la misma cookie de sesión.

## CMS

- **Datos:** `lib/cms/project-data.ts` define los límites y lo que se exige para publicar. Si cambia la estructura, suba `PROJECT_SCHEMA_VERSION` y convierta las versiones anteriores en `readRevisionData`.
- **Versiones:** cada guardado crea una revisión que no se puede cambiar ni borrar. Solo se publica la revisión exacta que se envió a revisión. Al guardar, se comprueba que nadie haya guardado otra antes.
- **Sitio:** `lib/server/public-projects.ts`. Publicar, ocultar, mostrar u ordenar usa `updateTag(PROJECTS_TAG)`. Las direcciones anteriores están en `content_redirect`.
- **Vista previa:** `/vista-previa/proyectos/[id]/[revision]` usa el mismo `ProjectView` del sitio. Exige sesión y permiso, no se guarda en caché y está bloqueada para buscadores.
- **Editor:** `components/cms/`. Las Server Actions se llaman con `runAction`, para que una falla de conexión no cierre la página ni borre lo escrito.
- **Archivos:** `lib/server/media.ts`. Las fotos se vuelven a crear en WebP, sin datos ocultos. `lib/cms/mp4.ts` revisa los videos. Se guardan en `.local/media` con su huella como nombre y **son públicos en `/medios/`**. La carga está desactivada en producción hasta crear Vercel Blob; crearlo necesita su autorización.

### Caché de las rutas con `[slug]`

Next crea una plantilla general para cada ruta como `/proyectos/[slug]` y guarda en ella datos con caché. Al probar la versión compilada, esto causó dos errores:

1. Después de ocultar un proyecto, el primer visitante todavía recibía la ficha, porque la plantilla no tenía la etiqueta `PROJECTS_TAG`. Por eso `ProjectPage` lee los proyectos **antes** de esperar la dirección. No quite esa lectura. Si otra ruta con `[slug]` pasa al CMS, haga lo mismo con su etiqueta.
2. Al volver a crear la plantilla, `usePathname()` fuera de `<Suspense>` causaba un error 500 en todas las fichas. Por eso `NavLinks` lo usa dentro de `<Suspense>`. Haga lo mismo con cualquier componente que lea la dirección en el navegador.

**El servidor de desarrollo, las pruebas y la compilación no detectan estos errores.** Después de cambiar la caché o estas páginas, pruebe con `next build` y `next start`: oculte un proyecto y revise la **primera** respuesta de su ficha y la de otra ficha. Después muéstrelo y revise de nuevo.

### Direcciones anteriores

La página empieza a enviarse antes de buscar la dirección, así que Next no puede responder con un código 308. Responde 200 y lleva de inmediato a la dirección nueva. Por la misma razón, un proyecto que no existe puede responder 200 en la primera visita, con el contenido de «no encontrada» y `noindex`. Para usar siempre los códigos 308 y 404, habría que buscar la dirección antes de iniciar la respuesta.

## Reglas de seguridad

- **Acceso:** no hay registro público. `/api/auth` solo permite las rutas de `allowedAuthRoutes` y las solicitudes que vienen de `BETTER_AUTH_URL`.
- **Segundo factor:** se pide en cada ingreso. Cada sesión guarda si lo usó; sin esa marca no entra al panel. Al activarlo, se cierran las sesiones que solo usaron la contraseña.
- **Sesiones:** duran máximo 12 horas. Los bloqueos y los cambios de roles tienen efecto inmediato.
- **Cambios de usuarios:** exigen confirmar la identidad (dura 10 minutos). Nadie puede cambiar su propio acceso. Los cambios se hacen de uno en uno para que siempre quede un administrador activo.
- **Invitaciones:** vencen en 72 horas y sirven una sola vez. La base solo guarda el hash del código, que va después de `#` para que no llegue al servidor al abrir la página.
- **CMS:** el editor no puede publicar y el publicador no puede editar, salvo que una persona tenga los dos roles. El servidor comprueba el permiso en cada cambio.
- **Auditoría:** la aplicación solo puede leer y agregar. También registra los cambios de proyectos y archivos. Un *trigger* también bloquea los cambios accidentales del dueño. El dueño podría quitar ese *trigger*, así que su clave debe protegerse y las copias externas siguen siendo necesarias.
- **Límites:** hay límites por IP y por cuenta. Los de los formularios están en la base; si falla, usan la memoria del servidor para no perder solicitudes. El ingreso no tiene ese respaldo: si la base falla, no se puede entrar.

### Restablecer la verificación de otra persona

**Primero llame a la persona a un número conocido** y compruebe que hizo la solicitud. Al restablecerla, quien tenga la contraseña podrá activar un segundo factor nuevo. Si sospecha que alguien la conoce, bloquee la cuenta. Antes de reactivarla, la persona debe recuperar el control de su correo y cambiar la contraseña. Por ahora, una cuenta bloqueada no recibe el enlace para cambiarla, así que este caso necesita apoyo técnico.

## Datos personales que se guardan

- Nombre, correo, roles y fechas de las cuentas e invitaciones.
- Dirección IP y navegador de cada sesión. El límite de ingreso de Better Auth también guarda la IP.
- Acciones en la auditoría. El correo aparece al crear una invitación.

Los límites propios guardan un código (HMAC) en lugar de la IP o el correo. **Pendiente:** definir cuánto se conserva cada dato y crear una limpieza automática de sesiones vencidas, verificaciones y límites de ingreso.

## Pendiente antes de usar datos reales

- Probar Neon, incluidos el usuario limitado, el pooler y las migraciones.
- Usar un plan comercial de Vercel, un dominio verificado para los correos y claves propias de producción.
- Crear Vercel Blob público y pasar allí los archivos subidos al CMS. También hay que definir cómo retirar un archivo privado que se suba por error: archivarlo no lo quita de su enlace.
- Probar `CMS_PROJECTS=1` en Vercel, sobre todo al ocultar y mostrar un proyecto: su caché puede funcionar distinto a la de este computador.
- Probar los correos reales de invitación y cambio de contraseña.
- Definir la política de datos, los tiempos de conservación y las copias externas. También hay que ensayar una restauración.
- Agregar alertas de accesos sospechosos y errores. Los intentos fallidos se limitan, pero todavía no generan alertas.
- Hacer la revisión de seguridad independiente del plan.
