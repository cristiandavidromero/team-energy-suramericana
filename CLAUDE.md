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

## Dirección visual (resumen; el detalle está en `docs/brief.md` §2)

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

- **Origen:** carpeta de SharePoint "18. Material fotográfico", **sincronizada con OneDrive** en este PC.
  - Ruta local: `PENDIENTE — la indica el usuario`.
- Esa carpeta es **solo lectura**: no se modifica, mueve, borra ni hace pública. No se sirven archivos desde SharePoint.
- **Flujo:**
  1. Revisar el material y proponer una selección por uso (hero, proyectos, equipo, proceso).
  2. El usuario aprueba la selección.
  3. Procesar con `scripts/`:
     - Fotos: `sharp`, máximo 2560 px, WebP calidad ~80, sin metadatos EXIF/GPS.
     - Videos: `ffmpeg`, H.264 MP4, 1080p o 720p, sin audio, `-crf 26–30`, `+faststart`, más un póster JPG/WebP. Hero de menos de 8 MB y 8–15 s en bucle.
  4. Guardar el resultado en `public/media/{hero,proyectos,equipo,obra}/` y registrarlo en `content/media.ts`.
- Los videos largos o institucionales van a YouTube o Vimeo (embebidos). Si el peso total crece mucho, se mueven a Vercel Blob.
- Mientras no haya material, se usan placeholders neutros de marca (bloques navy con la retícula), **nunca stock**.

## Hitos

Estado: `[ ]` pendiente · `[~]` en curso · `[x]` hecho. Actualizar este bloque al cerrar cada hito.

### Hito 0 — Preparación (usuario)
- [ ] Sincronizar la carpeta "18. Material fotográfico" con OneDrive y anotar la ruta arriba.
- [x] Logo: `assets/brand/logo-original.jpg` (JPG 1024×1024, fondo blanco). En el Hito 1 se generan las variantes: PNG/WebP con fondo transparente para fondos navy, versión horizontal para el header y favicon.
- [ ] Confirmar teléfono/WhatsApp y correo (el brochure y la web vieja no coinciden; ver brief §4).
- [ ] Revisar los puntos [CONFIRMAR] del brief.
- [ ] Cuentas de GitHub y Vercel.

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
  - Sección "Entidades con las que articulamos" hasta tener los logos y el permiso.
  - Video del hero en el Hito 4 (`MediaSlot`).

### Hito 3 — Páginas internas ✅
- [x] `/proyectos`:
  - Filtros por estado y tipo como enlaces, con el estado en la URL (`?estado=&tipo=`), leídos dentro de `Suspense`.
  - Estado vacío cuando ningún proyecto cumple los filtros.
- [x] `/proyectos/[slug]`:
  - 9 fichas prerenderizadas con `generateStaticParams`, envueltas en `Suspense` para que la navegación entre proyectos sea instantánea.
  - Cada ficha tiene ficha técnica, galería reservada (`MediaSlot`) y enlaces al proyecto anterior y siguiente.
  - `dynamicParams` no es compatible con Cache Components; una URL desconocida responde con `notFound()`.
- [x] `/soluciones`: 4 líneas de servicio con lo que incluye cada una y proyectos relacionados, una sección "Para quién trabajamos" y el proceso. TESA 3000 queda fuera hasta confirmar su ficha.
- [x] `/nosotros`: empresa, propósito, misión, visión, 5 valores y la frase del equipo. La foto del equipo llega en el Hito 4.
- [x] `/contacto`: canales de contacto y un espacio para el formulario (Hito 5).
- Componentes nuevos:
  - `PageHeader`, con migas de pan.
  - `ProjectGrid` y `ProjectFilters`.
  - `ProjectPlate` con la opción `linked`, que convierte toda la placa en un enlace.

### Hito 4 — Fotos y videos
- [ ] Inventario de la carpeta sincronizada y propuesta de selección para aprobación.
- [ ] Scripts `scripts/optimize-images` y `scripts/optimize-videos` (ffmpeg instalado vía `winget` si falta).
- [ ] Video del hero con póster, galerías de proyectos y fotos de equipo y obra.
- [ ] Reemplazar todos los placeholders y llenar `content/media.ts`.

### Hito 5 — Formulario y contacto
- [ ] Formulario "Solicitar evaluación energética" (nombre, empresa, sector, ciudad, consumo mensual aproximado, teléfono, correo y mensaje).
- [ ] Server Action con validación `zod`, honeypot anti-spam y envío con Resend.
- [ ] Estados de envío, error y éxito accesibles.
- [ ] Enlaces de WhatsApp con mensaje prellenado y mapa embebido (carga diferida).

### Hito 6 — SEO y calidad
- [ ] Metadata por página, imagen OG, `sitemap.ts`, `robots.ts` y JSON-LD `LocalBusiness`.
- [ ] Auditoría `web-design-guidelines` completa y `/code-review`.
- [ ] Lighthouse: 90 o más en Performance, Accessibility, Best Practices y SEO (móvil).

### Hito 7 — Publicación
- [ ] Repositorio en GitHub y proyecto en Vercel.
- [ ] Variables de entorno (Resend) configuradas en Vercel.
- [ ] Publicado en el dominio por defecto `*.vercel.app`. **No** se conecta ni se modifica teamenergysuramerica.com.

## Comandos

```bash
npm run dev     # desarrollo
npm run build   # compilación de producción (debe pasar antes de cerrar hito)
npm run lint
```
