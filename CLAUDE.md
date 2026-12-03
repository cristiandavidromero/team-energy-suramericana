# TEAM ENERGY SURAMÉRICA — Sitio web

Sitio corporativo de TEAM ENERGY SURAMÉRICA S.A.S. (Yopal, Casanare, Colombia): ingeniería solar fotovoltaica, suministro, instalación, puesta en marcha, legalización, mantenimiento, almacenamiento BESS y parques solares para empresas, fincas e industrias.

Objetivo: un sitio premium, profesional y rápido que **no parezca una plantilla ni algo hecho con IA**. Idioma: español (Colombia), tratamiento de "usted".

## Fuente de verdad

- **`docs/brief.md`**: posicionamiento, dirección visual, mapa del sitio, secciones del inicio, textos, proyectos y contacto. Léelo antes de cada hito.
- **https://teamenergysuramerica.com** es ahora este sitio (2 de diciembre de 2026; ver «Producción»). El WordPress anterior se borró. Cambios en el DNS de Hostinger solo con autorización del usuario.
- Brochure original: `C:\Users\Usuario\Downloads\BROCHURE TEAM ENERGY.pdf` (476 MB; leerlo con `pdftotext`, no con Read).

## Reglas de contenido (no negociables)

1. **No inventar** cifras, clientes, testimonios, certificaciones, años de experiencia ni reseñas. Solo se usa lo que está en `docs/brief.md`.
2. Lo marcado **[CONFIRMAR]** en el brief se muestra solo si ya está confirmado; mientras tanto se deja fuera o se marca con `// TODO(confirmar)` en el código.
3. No se usan fotos de stock. Solo material propio de la empresa (ver "Fotos y videos").
4. Las cifras UPME siempre llevan su fuente: "Cifras aproximadas con base en reportes y proyecciones UPME 2022–2030".

## Stack

- Next.js (última versión estable) con App Router, Server Components por defecto y TypeScript en modo `strict`.
- Tailwind CSS v4: tokens en `@theme`, dentro de `app/globals.css`.
- shadcn/ui: componentes en `components/ui/`, adaptados a la marca y nunca con el estilo por defecto.
- Motion (el antiguo Framer Motion): se importa desde `motion/react`, solo en Client Components pequeños.
- Fuentes con `next/font/google`: Archivo (títulos), IBM Plex Sans (texto) e IBM Plex Mono (datos técnicos).
- Formulario: Server Action con validación `zod`, envío con Resend (hito 5).
- Gestor de paquetes: `npm`.

## Skills

Úsalas en cada hito que aplique:

- `frontend-design`: dirección estética y decisiones visuales.
- `vercel-react-best-practices`: rendimiento de React/Next.
- `vercel-composition-patterns`: API de componentes reutilizables.
- `web-design-guidelines`: auditoría de UI, accesibilidad y UX al cerrar cada página.
- `shadcn`: añadir y componer componentes de shadcn/ui.

## Rediseño "premium oscuro" (vigente, reemplaza lo que contradiga abajo)

El usuario pidió algo mucho más impactante y distinto del sitio viejo (WordPress blanco). La dirección se basa en sitios de energía premiados (ON Energy, SOTD de Awwwards en marzo de 2026; Moxion Power; la calculadora de Faers).

- **Tema oscuro por defecto** ("cielo nocturno"):
  - Fondo `#050c1f`, superficies `#0b1733` y `paper` = `#08132d`.
  - Texto `#eef2f8`. Ámbar `#F5A623` solo para acentos, cifras y CTAs.
  - Botón `secondary` blanco.
- **Inicio:**
  - Hero cinematográfico (video, título revelado línea por línea y cinta de proyectos en movimiento, `project-ticker`).
  - Bento de impacto con `CountUp` (`home-impact`).
  - Calculadora de ahorro por día, mes o año (`savings-calculator` + `lib/calculator.ts`; los valores están en el CMS o en `content/site-data.ts`).
  - Contexto UPME, segmentos con pestañas numeradas (`home-segments`), servicios, placas de proyectos y proceso.
- **Movimiento permitido:**
  - Revelado del título, marquee, conteos al entrar en pantalla y línea del proceso.
  - Siempre con `prefers-reduced-motion`. Las utilidades viven en `globals.css`: `line-mask`, `line-rise`, `animate-marquee`, `animate-pulse-ring`.
- **Calculadora:** los supuestos son de referencia y están marcados con `TODO(confirmar)`: tarifa 900 COP/kWh, 4,5 HSP, PR 0,8, 0,126 kg CO₂/kWh. Se muestran al usuario y el enlace "Solicitar evaluación con estos datos" prellena el campo de consumo del formulario.
- **Skills de diseño instaladas:** `ui-ux-pro-max` (sin Python en este PC: consultar sus CSV en `~/.claude/skills/ui-ux-pro-max/data`), `improve-animations`, `find-animation-opportunities`, `animation-vocabulary` y `vercel-react-view-transitions`.
- **Para revisar el diseño completo:** el panel del navegador recorta. Usar la captura de página completa de Lighthouse (`fullPageScreenshot`); el hero tiene una altura máxima de 64rem para que esto funcione.

## Dirección visual original (resumen; el detalle está en `docs/brief.md` §2)

- **Concepto "Ingeniería en campo"**: fichas técnicas de ingeniería sobre fotografía real de obra.
- **Paleta del logo**:
  - navy `#0B1F4A` / `#16357A`
  - ámbar `#F5A623` (acento y CTAs)
  - rojo `#A01414` (casi nunca)
  - fondo `#FCFCFD` y "aluminio" `#EEF1F5` para secciones claras (frío, como los marcos de los paneles; se descartó el crema cálido por genérico)
  - Proporción: 60 % claro, 30 % navy, 10 % ámbar.
- **Elemento firma**: la **placa de características** (`components/projects/project-plate.tsx`), inspirada en las placas técnicas de inversores y paneles: nombre, potencia grande en ámbar, estado con indicador y alcance. Es el único lugar "audaz"; lo demás se mantiene sobrio. La retícula de celdas (`texture-cells`) es la textura de fondo.
- **Movimiento** (pocos momentos y deliberados):
  - Entrada del hero al cargar, solo con CSS.
  - Línea del proceso que se "energiza" con el scroll.
  - Nada de fade-up en cada sección, contadores ni hover en tarjetas no interactivas. Solo se animan `opacity` y `transform`. Siempre respetar `prefers-reduced-motion`.
- **Copy y tipografía**:
  - Encabezados en minúscula de oración.
  - Etiquetas (`text-eyebrow`) solo cuando aportan información, nunca en mayúsculas sostenidas.
  - Sin "A · B · C" ni flechas → en botones.
  - Numeración (01, 02…) solo en secuencias reales, como el proceso.
  - Mono (IBM Plex Mono) solo para datos técnicos.
- **Prohibido**: degradados morados, glassmorphism genérico, íconos de sol caricaturescos, grids de cards idénticas como único recurso, emojis en la UI, y la fuente Inter como display.

## Estructura

```
app/
  (site)/layout.tsx         Header + Footer
  (site)/page.tsx           Inicio
  (site)/soluciones/
  (site)/proyectos/[slug]/
  (site)/nosotros/
  (site)/contacto/
components/
  ui/                       shadcn (adaptados)
  layout/                   Header, Footer, MobileNav, WhatsAppButton
  sections/                 Secciones de página (Hero, Stats, Process…)
  primitives/               Section, Container, Eyebrow, Heading, SpecLabel…
  motion/                   Reveal, CountUp, StaggerGroup (client)
content/
  site.ts                   Nombres, menú y botones
  site-data.ts              Secciones fijas (origen del CMS)
  projects.ts               Proyectos (origen del CMS)
  academia/, catalogo/…     Artículos, productos y demás colecciones
  logos.ts, media.generated.ts
lib/                        utilidades (cn, formatters)
public/media/               Solo versiones optimizadas
scripts/                    Pipeline de medios (sharp / ffmpeg)
docs/brief.md
```

## Convenciones de código

- Next.js 16 trae cambios importantes: antes de usar una API, revisar `node_modules/next/dist/docs/` (ver `AGENTS.md`).
- Con Cache Components:
  - `new Date()` o `Math.random()` en Server Components van dentro de `"use cache"`.
  - Las rutas visitadas quedan montadas (Activity), así que los menús y diálogos se cierran con `onNavigate` del `Link`.
- Utilidades de marca en `globals.css`:
  - Texto: `text-display`, `text-headline`, `text-title`, `text-lead` y `text-eyebrow`.
  - Textura: `texture-cells` (sobre navy) y `texture-cells-ink` (sobre claro). No llevan prefijo `bg-` para que `cn()` no las confunda con colores de fondo y las elimine.
- Botones: variantes `default` (ámbar), `secondary` (navy), `inverse` (sobre fondos oscuros), `outline` y `ghost`. Para enlaces se usa `<Link className={buttonVariants(...)}>`.
- Logo: las variantes se regeneran con `node scripts/brand-assets.mjs`.

- Server Components por defecto; `"use client"` solo en la hoja interactiva más pequeña posible.
- El contenido vive en `content/*.ts` con tipos exportados; los componentes no llevan textos de negocio fijos.
- Composición antes que props booleanas (compound components cuando haga falta).
- Imágenes siempre con `next/image`: `sizes` correcto, `alt` descriptivo en español y `priority` solo en el hero.
- Accesibilidad:
  - HTML semántico, un solo `h1` por página.
  - Foco visible, contraste AA, navegación por teclado y un enlace de "saltar al contenido".
- Responsive mobile-first, probado a 375, 768, 1280 y 1536 px.
- Sin `any`. `npm run lint` y `npm run build` deben pasar antes de cerrar un hito.
- Commit al cerrar cada hito o subhito estable (mensaje en español, imperativo).

## Fotos y videos

- **Origen:** el usuario descargó la carpeta de SharePoint "18. Material fotográfico" como ZIP.
  - ZIP: `C:\Users\Usuario\Desktop\recursosTeamEnergy\OneDrive_2026-11-13.zip`
  - Descomprimido en: `C:\Users\Usuario\Desktop\recursosTeamEnergy\extraido\18. Material fotografico`
  - Subcarpetas: `CEREBROS MARKETING` (dron: cubiertas urbanas y rurales, sin proyecto asociado), `Equipo`, `GD Tauramena`, `MANI` (renders), `Tesa 3000`, `VIDEOS` (vacía).
- Esa carpeta es **solo lectura**: no se modifica, mueve, borra ni hace pública.
- **Flujo:**
  1. La selección vive en `scripts/media-manifest.mjs` (id, archivo de origen, salida y `alt` en español).
  2. `npm run media` (`scripts/optimize-media.mjs`) procesa y escribe `content/media.generated.ts`:
     - Fotos: `sharp`, máximo 2400 px, WebP calidad 80, sin EXIF/GPS, con `blurDataURL`.
     - Videos: `ffmpeg-static` (binario local del proyecto), H.264 sin audio con `+faststart`. Se generan 1080p (CRF 31) y 720p (CRF 27), más un póster WebP.
     - Solo procesa los archivos que faltan; con `-- --force` rehace todo. Para otra carpeta de origen: `MEDIA_SOURCE=<ruta>`.
  3. `content/site-data.ts` y `content/projects.ts` dicen dónde se usa cada archivo. Con el CMS activo, se decide en el panel.
- Uso en componentes: `img(id)` con `next/image` (`placeholder="blur"`). La galería de proyecto está en `components/media/project-gallery.tsx` y el video del hero en `components/media/hero-video.tsx` (pausa con botón y con `prefers-reduced-motion`).
- Los videos largos o institucionales van a YouTube o Vimeo (embebidos). Si el peso total crece mucho, se mueven a Vercel Blob.
- **Nunca stock.** Un proyecto sin fotos no muestra galería.
- **Fotos por proyecto:** la prueba de cada asignación está en `docs/fotos-proyectos.md`. No asignar fotos sin prueba (brochure, GPS, letrero o confirmación de la empresa). Las imágenes sacadas del brochure están en `assets/brochure/` y se declaran en el manifiesto con `local: true`.

## Plataforma: CMS, portal de clientes y referidos (fases 1 a 6 y base de la 7 aprobadas; fase 8 preparada)

- **Plan:** `docs/plan-plataforma.md`, aprobado el 1 de diciembre de 2026. **Cada fase necesita la aprobación del usuario antes de empezar la siguiente.**
- **Guías:** `docs/base-de-datos.md` (técnica; léala antes de cambiar la base, el acceso, los permisos, el CMS, el portal o la caché), `docs/guia-cms.md` y `docs/guia-portal.md` (manuales del equipo) y `docs/inventario-textos.md` (dónde se edita cada texto).
- **Entorno de pruebas en la nube (2 de diciembre de 2026):** Neon gratis `team-energy-pruebas`, Blob privado `team-energy-privado-pruebas` y Blob público `team-energy-publico-pruebas`, en Washington, en la cuenta personal Hobby y conectados **solo a Development y Preview**, con datos ficticios. Configuración en `.local/pruebas-nube.env` (sin comillas); se inicia con `node .local/nube-dev.cjs` (puerto 3100; antes detenga el servidor del puerto 3000, porque Next.js no permite dos en la misma carpeta). Producción espera la cuenta Pro de la empresa (D7). Los comandos de Vercel que crean recursos reescriben `.env.local`: use `--no-env-pull`.
- **Fase 8 (preparada y probada en la nube de pruebas):** guía `docs/salida-produccion.md`. Almacén privado en Vercel Blob con subida directa (`PRIVATE_BLOB_READ_WRITE_TOKEN`), fotos y videos del CMS en Blob público (`PUBLIC_BLOB_READ_WRITE_TOKEN`; nunca se lee `BLOB_READ_WRITE_TOKEN`), limpieza diaria (`vercel.json`, `CRON_SECRET`), copias cifradas de la base (`npm run db:copia` / `db:restaurar`) y de los archivos (`npm run archivos:copia` / `archivos:restaurar`, `BACKUP_KEY`), y alertas (`lib/server/alerts.ts`): los controles de acceso marcan sus errores con `deniedUserId`, que se cuentan fuera de la transacción. **Crear Neon, Blob o dominios necesita la autorización del usuario.** El `overrides` de `zod` en `package.json` corrige una alerta de `@vercel/blob`: no lo quite.
- **Fase 7 (base sin marca aprobada, solo en local; falta el piloto):** «Mi generación» con lecturas diarias cargadas en CSV por el gestor (`/admin/proyectos-clientes/[id]/generacion`). Una lectura por fuente y día; un día sin lectura es «Sin datos», nunca 0. Falta D15: inventario de inversores, piloto y conexión con la API del fabricante. **No inventar marcas, modelos ni lecturas.**
- **Fase 6 (aprobada, solo en local, cerrada hasta D14):** referidos con condiciones **ficticias**. Página `/referidos` (noindex, fuera del menú y del sitemap), área `/referidos/panel`, Comercial en `/admin/referidos`, condiciones en `/admin/referidos/condiciones` (administrador) y comisiones en `/admin/comisiones` (Finanzas). Guía: `docs/guia-referidos.md`.
  - **No activar el programa sin D14.** Una versión ficticia nunca abre el programa en producción; una real necesita `REFERRALS_ENABLED=1`.
  - **Nunca inventar porcentajes, bases, causación ni condiciones reales.** El 2 % y el 4 % de las pruebas son ficticios.
  - La base impide prospectos activos duplicados y exige tres personas distintas (y distintas del referidor) en cada comisión.
- **Fase 5 (aprobada, solo en local):** mantenimiento (otro tipo de registro), pagos en `/admin/pagos` (rol Finanzas) y soporte en `/admin/soporte` (rol Soporte); en el portal, `/pagos` y `/soporte` de cada proyecto.
  - Los pagos y el historial de soporte **solo se agregan**: un error de pagos se corrige con una anulación. El cliente ve los pagos solo si la empresa lo autoriza (`can_see_payments`) y Finanzas los muestra.
  - Las notas internas nunca llegan al cliente. Los avisos por correo no llevan el texto. Sin adjuntos de clientes hasta tener antivirus (D11).
  - D12 y D13 siguen pendientes: no inventar fuentes de pago, tiempos de respuesta ni canales de emergencia.
- **Fase 4 (aprobada, solo en local):** empresas en `/admin/clientes`, gestores en `/admin/proyectos-clientes` y portal en `/mi-team-energy`, con 8 módulos.
  - Los datos de un proyecto solo se leen con `authorizeManager` o `authorizeClient` (`lib/server/private-projects.ts`). El cliente ve solo lo que sale de `buildClientView`.
  - Todo empieza oculto. Los archivos privados están en `.local/privado` y **no funcionan en producción** hasta crear Vercel Blob privado. La revisión de PDF no es un antivirus (D11): solo el equipo sube archivos.
  - **Nunca inventar pesos de etapas (D10), fechas, certificaciones ni garantías.** El portal no declara cumplimiento del RETIE.
  - Los encabezados de `/api/v1/files` están en `next.config.ts`: allí reemplazan los de la ruta.
- **Fase 3 (aprobada, solo en local):** todo el contenido acordado se edita en `/admin/contenido`, con vista previa en `/vista-previa/[type]/[id]/[revision]`. Hay 12 secciones fijas y 8 colecciones, contando los proyectos. Noticias, testimonios y personas del equipo son nuevos y **no tienen contenido: nunca lo invente**. En este computador, `CMS_CONTENT=1` hace que todo salga de la base local. Sin esa variable, sale de `content/`, que también es el origen de `npm run cms:importar`. Pruebe con una base temporal: **no borre la local, puede tener la cuenta del usuario**. Faltan la capacitación, Neon, Vercel Blob, las fichas en PDF y probar la caché en Vercel.
- **Fase 2 (aprobada, solo en local):** `/admin/proyectos`, con su propio editor, orden e indicadores, y la biblioteca en `/admin/archivos`.
- **Pendiente de la empresa (D5):** unidad de Maní (6.000 kW o 6 MWp) y qué proyectos suman potencia. ECO SUN (3.500 kW) está culminado, pero fue un diseño. **No mostrar la suma al público sin aprobación.**
- **Fase 1 (aprobada):** ingreso en `/acceso`, panel en `/admin` (usuarios, auditoría y cuenta propia), API `/api/v1` y límites de los formularios en la base. Falta probar Neon y los correos reales.
- **Borrar (2 de diciembre de 2026, pedido del usuario):** el administrador elimina cuentas (`deleteUser`: sin correo ni acceso, la fila queda con `deleted_at`), empresas sin proyectos y proyectos de clientes sin pagos; el Publicador y el Administrador (permiso `contenido.eliminar`; el Administrador también tiene `contenido.ver`) eliminan contenidos de colecciones, también publicados. Las tablas que solo agregan registros solo dejan borrar a las funciones de `drizzle/0015_permisos_borrar.sql`. La auditoría y los pagos nunca se borran.
- **Reglas del código:**
  - Cada servicio de `lib/server/` empieza con `authorize`. Los cambios de usuarios toman antes `lockUserManagement` y la auditoría se guarda en la misma transacción.
  - Una tabla nueva necesita permisos en otra migración y en las pruebas. Nunca cambie una migración ya aplicada.
  - Las rutas nuevas de Better Auth quedan cerradas hasta agregarlas a `allowedAuthRoutes`. Revise el código de Better Auth antes de actualizarlo.
  - Proyectos de clientes: se crean solo con el nombre en `/admin/proyectos-clientes` (`createProject`, que crea su «empresa» con el mismo nombre). La pestaña **Acceso del cliente** (`/admin/proyectos-clientes/[id]/acceso`, permiso `clientes.gestionar`) reemplaza a `/admin/clientes`, que ahora redirige. Al eliminar el último proyecto se borra su empresa. Se crean **visibles** y con la cuenta principal asignada (`PERMANENT_MANAGER_EMAIL`, por defecto teamenergysuramerica@gmail.com), que no se puede quitar. El panel ya no tiene «Ocultar al cliente» para el proyecto; los registros y archivos siguen empezando ocultos.
  - Cronograma (3 de diciembre de 2026): sale de la plantilla de la empresa (`lib/portal/construction-template.ts`: 4 fases, 27 actividades, responsable y días). Cada actividad (`project_stage`) tiene `phase` y `responsible`; el estado se calcula (`stageStatus`, con «Atrasado»). El peso es automático (`autoWeights`/`withAutoWeights`): cada fase conserva su peso de la plantilla (20/8/48/24) y lo reparte entre sus actividades; `saveStages` lo vuelve a calcular e ignora el que llega. Los proyectos nuevos empiezan con la plantilla **sin fechas** (no inventar fechas que vea el cliente); el gestor escribe el inicio y los días de cada actividad (el recuadro «Usar la plantilla» se quitó por pedido del usuario; `stagesFromTemplate` sigue para las pruebas). Diagrama y resumen en `components/portal/schedule-chart.tsx`. Bitácora de obra (`work_log`, `lib/server/work-log.ts`, pestaña `/bitacora`): solo el equipo; los rendimientos se calculan (`lib/portal/work-log.ts`). Al eliminar un proyecto, `delete_client_project` también borra su bitácora (migración 0019).
  - El código del segundo factor se pide **solo al iniciar sesión** (pedido del usuario, 2 de diciembre de 2026). Ninguna acción del panel vuelve a pedirlo.
  - Las páginas privadas llevan `export const instant = false` y `requirePage`. El layout no las protege.
  - En la API, `await connection()` va fuera del `try`: si se captura la señal de Next, queda guardado un error como respuesta fija.
  - En las rutas con `[slug]`, la página lee todos los datos antes de esperar la dirección; la ficha no lee datos con caché, excepto `getRedirect` si no encuentra el contenido. No quite el `Suspense` de `NavLinks`. De lo contrario, en la versión compilada se puede ver contenido oculto o fallar todas las fichas con error 500. Las pruebas y el servidor de desarrollo no lo detectan (ver "Caché de las rutas con `[slug]`" en la guía técnica).
  - Los datos del CMS llegan al sitio solo por `toPublic`, que quita los campos `private`. Las vistas deben aceptar borradores incompletos.
  - Si cambia los campos de un tipo, aunque solo agregue uno, suba su versión y convierta las revisiones anteriores. Si no, el sitio falla.
  - `openGraph` va en `app/layout.tsx`. No lo mueva a otro layout: se pierde la imagen para compartir.
  - En el panel, llame a las Server Actions con `runAction` y nunca reemplace lo que la persona escribió.
- **Pruebas:** `npm test` usa un PostgreSQL temporal. Debe pasar antes de cerrar cada fase.
- **Base local:** `npm run db:local` (déjelo abierto). En desarrollo, los correos de acceso quedan en `.local/correos`.
- **Arquitectura:** mismo proyecto de Next.js, Neon PostgreSQL con Drizzle, Better Auth, Vercel Blob (público y privado) y API REST solo donde haga falta.
- **Publicación:** la versión publicada no tiene base de datos. Hasta crear Neon, publique sin `CMS_CONTENT`: el sitio usará los archivos. **Los cambios hechos en el panel local no pasan solos a los archivos.**
- **Reglas fijas:** nunca usar datos reales fuera de producción ni en el repositorio público; no activar referidos sin condiciones aprobadas; no tocar el DNS de teamenergysuramerica.com sin autorización expresa.

## Producción (creada el 2 de diciembre de 2026)

Por decisión del usuario, en la cuenta personal de Vercel (Hobby, `david-04c9`) mientras llega la cuenta Pro de la empresa (D7).

- **Dominio:** `https://teamenergysuramerica.com`. El DNS sigue en Hostinger (`dns-parking.com`): `A @` → 216.198.79.1 y 64.29.17.1, `CNAME www` → Vercel. `www` y `team-energy-suramerica.vercel.app` redirigen al dominio (308). El WordPress de Hostinger se borró. **No toque** el MX, el SPF, `MS=…` ni `autodiscover`: son del correo Microsoft 365 de la empresa.
- **Base:** Neon `team-energy-produccion` (gratis, Washington; variables `NEON_PROD_*`, solo Production). `DATABASE_URL` es el usuario `team_energy_app` con *pooler*.
- **Almacenes:** Blob `team-energy-privado` y `team-energy-publico`, solo Production (`PRIVATE_BLOB_READ_WRITE_TOKEN` y `PUBLIC_BLOB_READ_WRITE_TOKEN`).
- **Correos:** Resend, cuenta `teamenergysuramerica`, dominio `teamenergysuramerica.com` verificado (São Paulo; registros `send`, `rsend`, `resend._domainkey` y `_dmarc` en Hostinger; **sin** el MX de recepción, que dañaría Microsoft 365). Remitente `no-reply@teamenergysuramerica.com`; respuestas (`AUTH_REPLY_TO_EMAIL`) y formularios (`CONTACT_TO_EMAIL`) a `teamenergysuramerica@gmail.com`. La clave `RESEND_API_KEY` la puso el usuario.
- **Contenido:** `CMS_CONTENT=1` desde el 2 de diciembre (importado y comparado: 31 páginas, 0 diferencias). **Los cambios del panel de producción no vuelven a `content/`.**
- **Primer administrador:** `teamenergysuramerica@gmail.com` (administrador, editor, publicador y gestor), con verificación en dos pasos.
- **Claves locales:** `.local/produccion.env` (Git lo ignora): `DATABASE_MIGRATION_URL`, `BACKUP_KEY` y las demás. Copias: `.local/copias`.
- **Falta:** segundo administrador, política de datos (D9) antes de clientes reales, copias diarias fuera del computador (D16), Google Search Console y redirecciones de las direcciones del WordPress anterior.

## Academia Team Energy (versión 3, en curso)

Centro de educación energética en `/academia`. **Publicado el 2 de diciembre de 2026** (versión 3), por pedido del usuario, aunque el equipo técnico todavía no revisa los capítulos.

- **Secciones** (submenú pedido por el usuario): `/academia/videos`, `/academia/articulos` y `/academia/cursos`. `/academia` es la portada. Los capítulos son los artículos técnicos (`/academia/articulos/[slug]`).
- **Videos:** un archivo por video en `content/videos/`, con su enlace de YouTube (`lib/videos.ts`). Todavía no hay. Sin videos, la página lleva `noindex` y no está en el sitemap.
- **Capítulos:** un archivo por capítulo en `content/academia/NN-nombre.md`. El número define el orden y el nombre, la URL. La guía para quien edita es `_LEEME.md` y la plantilla, `_plantilla.md`.
- **Textos** de las páginas de la Academia: `pagina_academia`, en `content/site-data.ts` o en el CMS.
- **Código:**
  - `lib/content-files.ts` es el lector común de la Academia, el catálogo y los resultados: lee y valida los archivos con `yaml` y `zod`. Los datos de los borradores no se validan hasta publicarlos. Un error detiene la compilación con un mensaje en español. `lib/academia.ts` define los datos de los capítulos.
  - `components/content/markdown-body.tsx` (también común) convierte el Markdown con `react-markdown` y `remark-gfm`. No interpreta HTML.
  - `components/academia/diagrams.tsx` tiene los diagramas `sistema`, `dia-solar` y `tipos`. Para agregar uno, inclúyalo también en `diagramNames`.
  - `outputFileTracingIncludes` (en `next.config.ts`) incluye los capítulos en el servidor.
- **Contenido:** las normas y los datos técnicos llevan fuente y fecha de revisión. No se ponen precios. Los artículos 23, 25 y 26 de la Resolución CREG 174 de 2021 cambiaron con la 101 072 de 2025 (transición ajustada por la 101 087 de 2025). Antes de editar el capítulo 2, revise el texto compilado en gestornormativo.creg.gov.co; muchas guías en internet explican la regla anterior.
- **Edición:** el usuario prefirió archivos de texto en lugar de un panel con usuario y contraseña.
- **Pendiente:** que el equipo técnico de la empresa revise los tres capítulos antes de publicarlos.

### Cursos y capacitaciones (nueva línea de negocio)

Publicados con la versión 3. Todavía no hay cursos reales; nunca inventar cursos, fechas, precios, instructores ni certificados.

- **Cursos:** un archivo por curso en `content/cursos/NN-nombre.md`, con su guía y plantilla. `_00-ejemplo.md` es ficticio: solo se ve en desarrollo, si no hay cursos publicados.
- **Cierre:** las inscripciones se cierran con `inscripciones: "cerradas"` o al terminar el día de `cierre` (hora de Colombia). Las páginas usan `cachedToday()`, que se renueva cada hora. La Server Action comprueba la fecha exacta y que el curso exista.
- **Formulario:** `components/courses/training-form.tsx`, `lib/training-schema.ts` y `app/(site)/academia/cursos/actions.ts`. Con `course` es una **preinscripción**; sin él, una solicitud de capacitación, que está disponible aunque no haya cursos.
- **Correo:** `lib/form-email.ts` es común con el formulario de contacto (Resend, mismo destinatario y límite de 5 envíos cada 10 minutos por IP y formulario).
- **Lo que no hace:** no cobra, no cuenta cupos, no guarda inscritos y no envía un correo de confirmación a la persona. La empresa confirma cada cupo y el pago.
- **Pendiente de la empresa:** cursos reales, precios, condiciones de pago, cancelación y devoluciones, política de tratamiento de datos, quién responde las solicitudes y si puede expedir certificados.

## Catálogo TESA (versión 3, en curso)

Catálogo de productos propios en `/catalogo`. Publicado con la versión 3.

- **Productos:** un archivo por producto en `content/catalogo/NN-nombre.md`, con su guía (`_LEEME.md`) y plantilla (`_plantilla.md`). Los textos de la portada están en `pagina_catalogo`, en `content/site-data.ts` o en el CMS.
- **Código:** `lib/catalog.ts` (datos, precio y enlaces para cotizar) y `components/catalog/`. El esquema de conexión se arma con `entradas` y `salidas`. Al compilar se comprueba que existan las fotos y el PDF.
- **Venta:** por cotización, con WhatsApp o `/contacto?producto=<nombre>`, que prellena el mensaje. No hay carrito ni pagos. `precio` es opcional y debe ser el total con impuestos.
- **Fotos:** van en `public/media/catalogo/`. Las de la TESA 3000 salen de `scripts/media-manifest.mjs`, que admite `crop` para recortar una foto.
- **TESA 3000:** los datos salen del afiche de la empresa (carpeta `Tesa 3000`) y de la publicación del 15 de octubre de 2026 en la web anterior. No agregar datos sin una ficha técnica.
- **Pendiente de la empresa:**
  - Confirmar los 3.000 W y si son de potencia continua.
  - Baterías (tipo y capacidad), autonomía, voltajes, límites de la entrada solar, medidas, peso, garantía, certificaciones, precio y qué incluye.
  - Fotos originales: las actuales parecen retocadas con IA (tomas y marcas de los interruptores deformadas), por eso llevan la nota "Imágenes de referencia".
  - Los demás productos TESA, si los hay.
- **Menú:** Academia tiene submenú (`children` en `content/site.ts`; `components/layout/nav-dropdown.tsx` en computador y lista en celular). Con 7 enlaces, el menú completo aparece desde 1280 px (`xl`). En pantallas más pequeñas se usa el menú desplegable.

## Resultados en la factura (versión 3, en curso)

Comparación de facturas antes y después en `/resultados`. Publicada con la versión 3, pero sin casos responde 404.

- **No hay casos reales todavía.** No se encontraron facturas ni ahorros medidos en el material. **Nunca inventar un caso ni publicar el ejemplo.**
- **Casos:** un archivo por caso en `content/resultados/NN-nombre.md`, con su guía (`_LEEME.md`) y plantilla (`_plantilla.md`). Los textos de la página están en `pagina_resultados`, en `content/site-data.ts` o en el CMS.
- **Ejemplo ficticio:** `_00-ejemplo.md` solo se muestra en desarrollo, con un aviso, y si no hay casos publicados. En producción sin casos, `/resultados` responde 404 y no hay sección, enlaces ni entrada en el sitemap.
- **Dónde aparece un caso:** `/resultados`, el Inicio (el primero, después de la calculadora), un enlace en `/proyectos` y la ficha del `proyecto` indicado. No está en el menú, porque no cabe a 1280 px.
- **Reglas (`lib/results.ts`):**
  - Los porcentajes siempre se calculan; nunca se escriben a mano. Si un valor sube, también se muestra.
  - Se comparan promedios cada 30 días de períodos de la misma época, antes y después de `inicio_operacion`, sin repetir facturas ni cruzar fechas.
  - Un caso no se publica sin `autorizacion_cliente: true`. El sitio no puede comprobar que la autorización exista.
- **Gráficas:** los kWh y los pesos van separados. Antes `#4f86e8` y después `#c97e08`, colores validados sobre `#071535` (contraste y daltonismo).
- **Privacidad:** las facturas originales nunca van en el repositorio. Las imágenes se publican con los datos personales ocultos. `publicado: false` no oculta un archivo en GitHub; revise los borradores antes de subir una versión al repositorio público.

## Factura adjunta en la evaluación energética (versión 3, en curso)

Campo opcional en el formulario de `/contacto`. Publicado con la versión 3.

- **Límites (`lib/bill-files.ts`):** hasta 3 archivos (PDF, JPG, PNG o WebP) que sumen 4 MB. `bodySizeLimit` es de 4,3 MB en `next.config.ts` y se aplica a todas las Server Actions. Vercel rechaza solicitudes de más de 4,5 MB: para aceptar más habría que subir los archivos a un almacenamiento privado.
- **Navegador:** `components/contact/bill-upload.tsx` y `lib/prepare-bill.ts`. Las fotos se vuelven a crear en JPG (máximo 2400 px), sin EXIF ni GPS; los PDF no cambian. Los archivos están en el estado de `ContactForm` y se agregan al enviar, para conservarlos si hay errores o falla la conexión.
- **Servidor:** `lib/read-bills.ts` revisa la cantidad, el tamaño y los primeros bytes, y cambia los nombres (`factura-1.pdf`). No analiza virus ni abre PDF con contraseña. No lee la factura ni calcula datos con ella.
- **Privacidad:** los archivos van adjuntos al correo de Resend y no se guardan en el sitio. Los registros de desarrollo no incluyen su contenido. Pueden quedar copias en Resend y en el buzón.
- **Probar sin enviar correos:** `RESEND_BASE_URL` apunta el SDK de Resend a un servidor local simulado.
- **Pendiente:** probar un envío real al publicar. La empresa debe definir quién ve las facturas, cuánto tiempo se conservan y su política de tratamiento de datos.

## Hitos

Estado: `[ ]` pendiente · `[~]` en curso · `[x]` hecho. Actualizar este bloque al cerrar cada hito.

### Hito 0 — Preparación (usuario)
- [x] Material fotográfico descargado (ver "Fotos y videos").
- [x] Logo: `assets/brand/logo-original.jpg` (JPG 1024×1024, fondo blanco). En el Hito 1 se generan las variantes: PNG/WebP con fondo transparente para fondos navy, versión horizontal para el header y favicon.
- [ ] Confirmar teléfono/WhatsApp y correo (el brochure y la web vieja no coinciden; ver brief §4).
- [ ] Revisar los puntos [CONFIRMAR] del brief.
- [x] Cuenta de Vercel (sesión activa en la CLI). GitHub: pendiente, opcional.

### Hito 1 — Base del proyecto ✅
- [x] `git init`, `.gitignore` y primer commit.
- [x] Next.js 16 + TypeScript + Tailwind v4 + ESLint en la raíz (Cache Components activado).
- [x] shadcn/ui (estilo `base-nova`, Base UI) y `motion` instalados.
- [x] Tokens de marca (colores, tipografía, radios, utilidades de texto y textura) en `app/globals.css`.
- [x] Fuentes con `next/font`; metadata base en español.
- [x] Variantes del logo: `public/brand/logo-full.png`, `public/brand/logo-mark.png`, `app/icon.png` y `app/apple-icon.png`.
- [x] Layout: Header con menú móvil, Footer, botón de WhatsApp, enlace "saltar al contenido" y página 404 de marca.
- [x] `content/site.ts` con navegación y contacto.

### Hito 2 — Inicio ✅
- [x] Primitivas `Section` y `SectionHeader`, `ProjectPlate`, `MediaSlot` (espacio para fotos y videos) y `MotionProvider` (LazyMotion con reduced motion).
- [x] Secciones: Hero, Por qué solar con la tabla UPME, Soluciones, Proyectos destacados, Proceso con su línea animada y Garantías. El contenido vive en `content/site-data.ts` y `content/projects.ts`, o en el CMS.
- [x] Revisión en navegador (375 px y 1366 px) y auditoría `web-design-guidelines` aplicada.
- Decisiones:
  - Se quitó la franja de cifras, porque sus totales estaban sin confirmar; las cifras reales van en las placas de proyecto.
  - El CTA final es el del footer.
- Pendiente:
  - (Resuelto: carrusel "Entidades con las que articulamos sus proyectos" en el Inicio, con 8 logos extraídos del brochure, ahora en `content/site-data.ts` y `content/logos.ts`. Falta confirmar el permiso de uso de marcas.)
  - (Resuelto en el Hito 4: video del hero.)

### Hito 3 — Páginas internas ✅
- [x] `/proyectos`:
  - Filtros por estado y tipo como enlaces, con el estado en la URL (`?estado=&tipo=`), leídos dentro de `Suspense`.
  - Estado vacío cuando ningún proyecto cumple los filtros.
- [x] `/proyectos/[slug]`:
  - 9 fichas prerenderizadas con `generateStaticParams`, envueltas en `Suspense` para que la navegación entre proyectos sea instantánea.
  - Cada ficha tiene ficha técnica, galería (Hito 4) y enlaces al proyecto anterior y siguiente.
  - `dynamicParams` no es compatible con Cache Components; una URL desconocida responde con `notFound()`.
- [x] `/soluciones`: 4 líneas de servicio con lo que incluye cada una y proyectos relacionados, una sección "Para quién trabajamos" y el proceso. La TESA 3000 está en el catálogo (ver "Catálogo TESA").
- [x] `/nosotros`: empresa, propósito, misión, visión, 5 valores y la frase del equipo. La foto del equipo llega en el Hito 4.
- [x] `/contacto`: canales de contacto y un espacio para el formulario (Hito 5).
- Componentes nuevos:
  - `PageHeader`, con migas de pan.
  - `ProjectGrid` y `ProjectFilters`.
  - `ProjectPlate` con la opción `linked`, que convierte toda la placa en un enlace.

### Hito 4 — Fotos y videos ✅
- [x] Inventario: 65 fotos y 6 videos.
- [x] Selección en `scripts/media-manifest.mjs`: 16 fotos y 1 video. Unos 20 MB en `public/media`.
- [x] Hero:
  - Video aéreo real de GD1 Tauramena a pantalla completa, con velo navy.
  - Botón de pausa y enlace a la ficha del proyecto.
  - Versión 720p para móvil.
- [x] Galerías:
  - GD1 Tauramena: 5 fotos reales.
  - GD + BESS Maní: 5 renders, con la nota "Renders del diseño".
- [x] Nosotros (equipo en campo y foto del equipo), Soluciones (tomas de dron para empresas, fincas e industrias) y Contacto (fachada de la oficina).
- [x] Se eliminó `MediaSlot`; no quedan placeholders.
- Material sin usar:
  - Videos C3523 y C3524: presentador en cubierta. Tienen audio y sirven para un video institucional.
  - DJI_0026: montaje de la celda con grúa, 45 s.
  - DJI_0900: cubiertas urbanas en 4K.
  - Afiche de la TESA 3000 (sus fotos sí se usan en el catálogo).

### Hito 5 — Formulario y contacto ✅
- [x] Formulario en `components/contact/contact-form.tsx`:
  - Campos: nombre, empresa, tipo de proyecto, ciudad, consumo o factura, teléfono, correo y mensaje.
  - Autorización de datos según la Ley 1581 de 2012.
- [x] Envío:
  - Server Action `app/(site)/contacto/actions.ts`, con el esquema `zod` compartido en `lib/contact-schema.ts`.
  - Honeypot `website` contra spam.
  - Envío por Resend con `replyTo` al correo del cliente.
- [x] Estados de envío, error y éxito:
  - `useActionState`, con errores junto a cada campo y foco en el primer error.
  - Los valores se conservan si hay error.
  - Spinner con "Enviando solicitud…" y mensaje de éxito que recibe el foco.
- [x] WhatsApp con mensaje prellenado y enlace "cómo llegar" a Google Maps. Se descartó el mapa embebido por peso y por las cookies de terceros.
- Variables en `.env.example`:
  - Sin `RESEND_API_KEY`: en desarrollo la solicitud se registra en la consola; en producción se muestra un error que remite a WhatsApp.
  - `onboarding@resend.dev` solo entrega al dueño de la cuenta Resend. Para producción hay que verificar un dominio.

### Hito 6 — SEO y calidad ✅
- [x] SEO:
  - Canonical por página, `app/sitemap.ts` (5 páginas y 9 proyectos) y `app/robots.ts`.
  - JSON-LD `LocalBusiness` en `components/seo/organization-jsonld.tsx`.
  - `lib/site-url.ts` resuelve la URL pública: `NEXT_PUBLIC_SITE_URL`, luego `VERCEL_PROJECT_PRODUCTION_URL`, luego localhost.
- [x] Imagen OG: `app/opengraph-image.png`, estática y de 172 KB.
  - Se generó una vez con `next/og` y se congeló como archivo, porque la ruta dinámica dependía de archivos que no viajan en la función de Vercel.
  - Para cambiarla, reemplace el PNG (1200×630).
- [x] `/code-review` alto: 10 hallazgos corregidos.
  - Correo con espacios.
  - BESS en minúscula.
  - `aria-describedby` en campos opcionales.
  - Límite de 5 envíos cada 10 min por IP (`lib/rate-limit.ts`).
  - Firma de configuración en `npm run media`.
  - Footer y pie del hero derivados de `content/`.
  - Se eliminó `logo-full.png`.
- [x] Lighthouse en móvil (servidor de producción local, conexión 4G lenta simulada):
  - Accesibilidad, buenas prácticas y SEO: **100** en todas las páginas.
  - Rendimiento: 86–91.
  - Mejoras aplicadas:
    - El LCP usa el póster de `next/image` y el video empieza después del `load` (nunca con ahorro de datos o 2G).
    - Íconos de 392 KB a 16 KB.
    - Motion carga sus funciones en diferido.
    - Ámbar oscuro `sun-700` para texto sobre fondos claros.
  - Lo que queda es sobre todo la fuente Archivo variable con eje `wdth` (88 KB). Quitar ese eje sube el puntaje, pero los títulos pierden el ancho expandido.

### Hito 7 — Publicación ✅
- [x] Proyecto Vercel `team-energy-suramerica` (scope `david-04c9`), vinculado en `.vercel/`.
- [x] Producción: **https://team-energy-suramerica.vercel.app**.
  - teamenergysuramerica.com no se tocó.
  - `.vercelignore` excluye `docs/`, `assets/` y `.claude/`.
- [x] Lighthouse en producción (móvil):
  - Rendimiento 90–96.
  - Accesibilidad, buenas prácticas y SEO: 100 en las 5 páginas.
- [x] Correo del formulario activo en producción.
  - Cuenta Resend: cristiand.romeroj@gmail.com.
  - Clave `sitio-web` con permiso "Sending access", guardada como Secret en Vercel (Production).
  - `CONTACT_TO_EMAIL=cristiand.romeroj@gmail.com` (Config, Production).
  - Remitente: `onboarding@resend.dev`. Sin dominio verificado, Resend solo entrega al correo dueño de la cuenta.
  - Prueba real enviada desde producción: estado **Delivered** en Resend.
  - Para enviar a otros correos o desde `@teamenergysuramerica.com`: verificar el dominio en Resend (requiere acceso al DNS) y luego cambiar `CONTACT_FROM_EMAIL` y `CONTACT_TO_EMAIL` en Vercel.
- [ ] Repositorio en GitHub (opcional): no hay `gh` en este PC. Se puede conectar desde Vercel → Settings → Git.

## Cómo publicar cambios

Producción (**versión 3, publicada el 2 de diciembre de 2026**) sale de la rama limpia, nunca de la carpeta de trabajo: `.vercelignore` reemplaza a `.gitignore`, y la carpeta tiene `.local` (claves de prueba y base local) y `.env.local`.

1. Commit en `main`.
2. Rama limpia `version3` (o la siguiente): el árbol de `main` sin `CLAUDE.md`, `docs/` ni `.claude/`, con la identidad noreply y como hijo de la versión anterior. Se arma con un índice temporal (`GIT_INDEX_FILE`, `git read-tree main`, `git rm --cached`, `git write-tree`, `git commit-tree`) sin tocar la carpeta de trabajo.
3. `git archive version3` a una carpeta temporal, copiar `.vercel/project.json` y, desde allí, `npx vercel deploy --prod`.
4. GitHub: solo la rama limpia, y solo con el repositorio privado (D3).

```bash
npx vercel env add RESEND_API_KEY production   # agrega una variable (luego otra publicación)
```

## Comandos

```bash
npm run dev     # desarrollo
npm run build   # compilación de producción (debe pasar antes de cerrar hito)
npm run lint
npm test             # seguridad de la plataforma (PostgreSQL temporal)
npm run db:local     # base local de desarrollo
npm run db:generate  # migración a partir de db/schema.ts
npm run db:migrate   # aplica las migraciones
```
