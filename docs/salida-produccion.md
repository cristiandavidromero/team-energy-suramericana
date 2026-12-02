# Salida a producción

Guía para publicar la plataforma (CMS, portal y referidos) con datos reales. **Producción existe desde el 2 de diciembre de 2026** en `https://teamenergysuramerica.com`, en la cuenta personal de Vercel mientras llega la cuenta Pro (D7). El detalle está en `CLAUDE.md` («Producción»). Siguen pendientes: segundo administrador, D9 antes de invitar clientes reales y copias diarias externas (D16). Cada servicio se crea a nombre de la empresa y con la autorización del usuario. Quien crea las cuentas acepta los términos y escribe las claves directamente en Vercel o en su gestor de contraseñas; **las claves nunca van al chat ni al repositorio**.

## Entorno de pruebas en la nube (creado el 2 de diciembre de 2026)

En la cuenta personal de Vercel (plan Hobby, `david-04c9`), **solo para pruebas y con datos ficticios**. No está conectado a Producción: el sitio publicado no cambió.

| Servicio | Nombre | Región | Conectado a |
| --- | --- | --- | --- |
| Neon (plan gratuito) | `team-energy-pruebas` (variables con prefijo `NEON_`) | Washington (iad1) | Development y Preview |
| Vercel Blob privado | `team-energy-privado-pruebas` | Washington (iad1) | Development y Preview |
| Vercel Blob público | `team-energy-publico-pruebas` (variable `PUBLIC_READ_WRITE_TOKEN`) | Washington (iad1) | Development y Preview |

- **Configuración local:** `.local/pruebas-nube.env` (Git lo ignora). Usa los nombres de la plataforma: `DATABASE_MIGRATION_URL` (dueño de Neon, conexión directa), `DATABASE_URL` (usuario `team_energy_app` con *pooler*, contraseña propia), `PRIVATE_BLOB_READ_WRITE_TOKEN`, `PUBLIC_BLOB_READ_WRITE_TOKEN`, `BETTER_AUTH_*` de prueba y `CMS_CONTENT=0`.
- **Iniciar el sitio contra la nube:** `node .local/nube-dev.cjs` (puerto 3100). Detenga antes el servidor de desarrollo normal: Next.js no permite dos en la misma carpeta. Cuentas ficticias: `.local/nube-seed.ts` y `.local/nube-editor.ts`. Pruebas de fotos, copias y alertas: `.local/nube-media.ts` y `.local/nube-video.ts`.
- **Comprobado con los servicios reales:**
  - Migraciones en Neon (PostgreSQL 18.7). El usuario de la aplicación entra por el *pooler* y no puede borrar la auditoría.
  - Subida directa desde el navegador de un PDF ficticio de 5,6 MB (más que el límite de 4,5 MB de Vercel) en 9,4 s. El servidor lo revisó y lo guardó en `privado/`; la cuarentena quedó vacía.
  - Descarga con los encabezados de protección y registro de la entrega en Neon.
  - Limpieza diaria contra Neon y el almacén.
  - Ensayo de copia y restauración en una base temporal de Neon: totales iguales, 11 s. La base temporal se borró.
  - Foto del CMS en el almacén público (`medios/<huella>.webp`, caché de un año) y el optimizador de imágenes, que rechaza fotos de otros almacenes.
  - Subida directa de un video de 6,9 MB en 1,3 s, revisado y guardado; la cuarentena quedó vacía y una ruta fuera de ella no recibe permiso.
  - Copia de los archivos (privados cifrados y públicos), una segunda copia sin repetir nada y restauración de una foto y un archivo privado borrados.
  - Una alerta registrada en la auditoría de Neon.
- **Lecciones:**
  - `vercel blob create-store` y `vercel integration add` reescriben `.env.local`: use `--no-env-pull`.
  - Copie las claves **sin comillas**: con comillas, la firma de la subida directa no coincide y el almacén responde «Access denied».
  - Use `sslmode=verify-full` en las direcciones de Neon.
  - Al conectar un almacén al proyecto, Vercel cambia `BLOB` por el prefijo: con el prefijo `PUBLIC` la variable se llama `PUBLIC_READ_WRITE_TOKEN`. En producción use el prefijo `PUBLIC_BLOB` (queda `PUBLIC_BLOB_READ_WRITE_TOKEN`) o copie la clave con ese nombre. El almacén privado de pruebas quedó como `BLOB_READ_WRITE_TOKEN`, que el sitio nunca lee.
  - Un archivo público borrado puede seguir saliendo de la red de Vercel por unos segundos, y uno restaurado puede tardar lo mismo en volver a verse.
- **Pendiente:** cuando exista la cuenta Pro de la empresa, crear allí los servicios de producción. Este entorno puede borrarse (`vercel blob delete-store` y el recurso de Neon en el panel de Vercel) o quedar para pruebas.

## 0. Decisiones previas

- **D7:** Vercel Pro a nombre de la empresa. El plan gratuito no es para uso comercial.
- **D8:** un dominio verificado en Resend para los correos de acceso y los avisos.
- **D9:** política de tratamiento de datos, autorizaciones y tiempos de conservación, revisados por un abogado (incluye Neon, Vercel y Resend, y el almacenamiento fuera de Colombia).
- **D3:** el repositorio de GitHub debe ser privado antes de guardar allí la plataforma.
- Al menos **dos administradores** de confianza, con la verificación en dos pasos y sus códigos de recuperación guardados.
- Una prueba de seguridad independiente antes de usar datos reales del portal o de referidos.

## 1. Servicios

| Servicio | Para qué | Variables en Vercel (Production) |
| --- | --- | --- |
| Neon (plan Launch o superior) | Base de datos, con 7 días de historial | `DATABASE_URL` (usuario `team_energy_app`, conexión con *pooler*) |
| Vercel Blob **privado** | Archivos de los clientes | `PRIVATE_BLOB_READ_WRITE_TOKEN` |
| Vercel Blob **público** (otro almacén) | Fotos y videos del CMS | `PUBLIC_BLOB_READ_WRITE_TOKEN` (también al compilar: de ella sale la dirección que acepta el optimizador de imágenes) |
| Resend con dominio propio | Correos de acceso y avisos | `RESEND_API_KEY`, `AUTH_FROM_EMAIL` |
| Better Auth | Sesiones | `BETTER_AUTH_SECRET` (al azar, 32+ caracteres), `BETTER_AUTH_URL` (https://…) |
| Vercel Cron | Limpieza diaria (`vercel.json`, 3:00 a. m. de Colombia) | `CRON_SECRET` (al azar) |

`DATABASE_MIGRATION_URL` (dueño, conexión directa) **no va en Vercel**: solo en el computador que aplica las migraciones. `BACKUP_KEY` tampoco: solo donde se hacen y restauran las copias.

## 2. Orden

1. Crear el proyecto de Neon en la región más cercana a las funciones de Vercel.
2. En un computador de confianza, con `DATABASE_MIGRATION_URL` y `DATABASE_URL` de producción: `npm run db:migrate`. Crea el usuario limitado de la aplicación con la contraseña de `DATABASE_URL` y aplica todas las migraciones.
3. Crear el almacén **privado** de Vercel Blob y guardar su clave como `PRIVATE_BLOB_READ_WRITE_TOKEN`. Desde ese momento, los archivos de los clientes van allí y el navegador los sube directo, sin el límite de 4,5 MB.
4. Crear el almacén **público** y guardar su clave como `PUBLIC_BLOB_READ_WRITE_TOKEN`. Las fotos y videos que se suban al panel irán allí; los videos se suben directo. Las fotos subidas antes en este computador (`.local/media`) no pasan solas: súbalas de nuevo desde el panel de producción.
5. Cargar las variables en Vercel y publicar **sin** `CMS_CONTENT`.
6. `npm run admin:invitar -- correo "Nombre"` contra producción; la persona crea su cuenta y activa la verificación. Después, invitar al segundo administrador.
7. `npm run cms:importar`, revisar el contenido en el panel y, cuando coincida, publicar con `CMS_CONTENT=1`.
8. Probar con una cuenta de prueba **de la empresa**: correos reales (incluida una alerta), un archivo privado, una foto y un video del CMS, la limpieza diaria y la caché al ocultar y mostrar un proyecto.
9. Empezar con pocos clientes.

## 3. Copias y restauración

- **Base de datos:** Neon guarda 7 días de historial. Además, cada día: `npm run db:copia` (con `DATABASE_MIGRATION_URL` y `BACKUP_KEY`) crea una copia cifrada en `.local/copias`; súbala a un almacenamiento externo de la empresa. **Sin `BACKUP_KEY` la copia no sirve:** guárdela en el gestor de contraseñas, aparte de las copias.
- **Ensayo de restauración** (antes de usar datos reales y cada trimestre): crear una base vacía, `npm run db:migrate` contra ella, y `RESTORE_DATABASE_URL=… npm run db:restaurar -- archivo.tecopia`. La restauración se niega a escribir sobre una base con datos. Compare los totales que muestra con los de la copia.
- **Archivos:** la copia de la base no incluye los archivos de Vercel Blob. Después de cada copia de la base: `npm run archivos:copia` (con `DATABASE_MIGRATION_URL`, `BACKUP_KEY` y las claves de los dos almacenes). Guarda en `.local/copias/archivos` los archivos de los clientes cifrados (`privados/<id>.tecopia`) y las fotos y videos públicos (`medios/`). Solo agrega lo nuevo y compara cada archivo con la huella de la base: si uno falta o cambió, lo informa y termina con error. Suba la carpeta completa al almacenamiento externo de la empresa.
- **Restaurar archivos:** primero la base; después `npm run archivos:restaurar -- carpeta`. Pone en su lugar los que falten, comprobando su huella, y nunca reemplaza uno que exista. Las fotos públicas vuelven a su dirección solo en el mismo almacén: si se crea otro, la base seguiría apuntando al anterior y la restauración lo informa.

## 4. Seguridad

- **Dependencias:** `npm audit --omit=dev` deja 4 alertas moderadas, todas de `drizzle-kit` (la herramienta que genera migraciones; no viaja al sitio). Se corrigieron la crítica (`cross-spawn`) y las demás; `zod` dentro de `@vercel/blob` se fuerza a la versión corregida con `overrides` en `package.json`.
- **Revisión de las superficies nuevas:**
  - **Subida directa:** pide sesión, el mismo origen y el gestor asignado. La ruta debe estar dentro de la cuarentena del registro, y el permiso dura 10 minutos, con tamaño y tipos limitados.
  - **Fin de la subida:** comprueba el permiso antes de tocar la cuarentena y revisa el contenido real.
  - **Limpieza:** compara la clave sin revelar coincidencias parciales.
  - **Copias:** cifradas y autenticadas (AES-256-GCM).
- **Alertas** (`lib/server/alerts.ts`): quedan en la auditoría («Alerta: …») y en los registros de Vercel, y los administradores activos reciben un correo como máximo una vez por hora por tipo. El correo no lleva datos personales ni el texto del error.
  - **Error inesperado:** en páginas, rutas y acciones (`instrumentation.ts`, `lib/server/api.ts` y `action.ts`). Solo se guarda dónde ocurrió y el tipo de error; el detalle queda en los registros de Vercel.
  - **Ingresos fallidos:** 25 contraseñas o códigos equivocados (de cualquier cuenta) en 15 minutos.
  - **Accesos negados:** 20 en una hora para la misma cuenta, por ejemplo un cliente que prueba direcciones de proyectos ajenos. Revise si debe suspenderla.
  - **Limpieza fallida:** la tarea diaria no terminó.
  - Los correos necesitan Resend con dominio propio (D8). Sin él, las alertas siguen en la auditoría y en los registros.

## 5. Volver atrás

- Vercel permite volver a la publicación anterior en un clic.
- Las migraciones solo agregan: una publicación anterior sigue funcionando con la base nueva. Antes de cada migración, haga una copia.
- Si algo falla con datos reales: ocultar el proyecto o suspender la empresa desde el panel corta el acceso de inmediato, sin borrar nada.

## Pendiente de código

- **Copias automáticas fuera del computador:** hoy `db:copia` y `archivos:copia` se ejecutan a mano y dejan los archivos en `.local/copias`. Falta decidir dónde se guardan las copias externas de la empresa (D16) y automatizarlas.
- **Limpieza de datos personales** al terminar su tiempo de conservación (depende de D9).
- **Piloto del monitoreo** con la API de un fabricante (D15) y **condiciones reales de referidos** (D14).
