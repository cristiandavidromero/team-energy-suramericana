# TEAM ENERGY SURAMÉRICA — Sitio web

Sitio corporativo de TEAM ENERGY SURAMÉRICA S.A.S. (Yopal, Casanare, Colombia): ingeniería solar fotovoltaica, suministro, instalación, puesta en marcha, legalización, mantenimiento, almacenamiento BESS y parques solares para empresas, fincas e industrias.

Objetivo: un sitio premium, profesional y rápido que **no parezca una plantilla ni algo hecho con IA**. Idioma: español (Colombia), tratamiento de "usted".

## Fuente de verdad

- **`docs/brief.md`**: posicionamiento, dirección visual, mapa del sitio, secciones del inicio, textos, proyectos y contacto. Léelo antes de cada hito.
- El sitio anterior **https://teamenergysuramerica.com** es **solo referencia** de contenido y secciones. No se toca su dominio, DNS ni hosting, y no se le hacen redirecciones.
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
  - Calculadora de ahorro por día, mes o año (`savings-calculator` + `content/calculator.ts`).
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
  site.ts                   Contacto, redes, navegación
  projects.ts               Proyectos tipados (fuente: brief)
  services.ts, process.ts, values.ts
  media.ts                  Manifiesto de imágenes y videos optimizados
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
  3. `content/media.ts` decide dónde se usa cada archivo: video del hero, `projectGalleries` y `audienceImages`.
- Uso en componentes: `img(id)` con `next/image` (`placeholder="blur"`). La galería de proyecto está en `components/media/project-gallery.tsx` y el video del hero en `components/media/hero-video.tsx` (pausa con botón y con `prefers-reduced-motion`).
- Los videos largos o institucionales van a YouTube o Vimeo (embebidos). Si el peso total crece mucho, se mueven a Vercel Blob.
- **Nunca stock.** Un proyecto sin fotos no muestra galería.
- **Fotos por proyecto:** la prueba de cada asignación está en `docs/fotos-proyectos.md`. No asignar fotos sin prueba (brochure, GPS, letrero o confirmación de la empresa). Las imágenes sacadas del brochure están en `assets/brochure/` y se declaran en el manifiesto con `local: true`.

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
- [x] Secciones: Hero, Por qué solar con la tabla UPME, Soluciones, Proyectos destacados, Proceso con su línea animada y Garantías. El contenido vive en `content/home.ts` y `content/projects.ts`.
- [x] Revisión en navegador (375 px y 1366 px) y auditoría `web-design-guidelines` aplicada.
- Decisiones:
  - Se quitó la franja de cifras, porque sus totales estaban sin confirmar; las cifras reales van en las placas de proyecto.
  - El CTA final es el del footer.
- Pendiente:
  - (Resuelto: carrusel "Entidades con las que articulamos sus proyectos" en el Inicio, con 8 logos extraídos del brochure, en `content/entities.ts`. Falta confirmar el permiso de uso de marcas.)
  - (Resuelto en el Hito 4: video del hero.)

### Hito 3 — Páginas internas ✅
- [x] `/proyectos`:
  - Filtros por estado y tipo como enlaces, con el estado en la URL (`?estado=&tipo=`), leídos dentro de `Suspense`.
  - Estado vacío cuando ningún proyecto cumple los filtros.
- [x] `/proyectos/[slug]`:
  - 9 fichas prerenderizadas con `generateStaticParams`, envueltas en `Suspense` para que la navegación entre proyectos sea instantánea.
  - Cada ficha tiene ficha técnica, galería (Hito 4) y enlaces al proyecto anterior y siguiente.
  - `dynamicParams` no es compatible con Cache Components; una URL desconocida responde con `notFound()`.
- [x] `/soluciones`: 4 líneas de servicio con lo que incluye cada una y proyectos relacionados, una sección "Para quién trabajamos" y el proceso. TESA 3000 queda fuera hasta confirmar su ficha.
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
  - Fotos de TESA 3000, a la espera de confirmar el producto.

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

```bash
npx vercel deploy --prod   # sube y publica en producción
npx vercel env add RESEND_API_KEY production   # agrega una variable (luego redeploy)
```

## Comandos

```bash
npm run dev     # desarrollo
npm run build   # compilación de producción (debe pasar antes de cerrar hito)
npm run lint
```
