# Brief — Sitio web TEAM ENERGY SURAMÉRICA S.A.S.

Fuente de verdad para construir el sitio con Claude Code. Contenido tomado del brochure 2026 y del sitio anterior (teamenergysuramerica.com). Lo marcado **[CONFIRMAR]** debe validarlo la gerencia antes de publicar.

---

## 1. Posicionamiento

- **Qué somos:** empresa colombiana (Yopal, Casanare) de ingeniería solar fotovoltaica: ingeniería, suministro, instalación, puesta en marcha, legalización, mantenimiento, almacenamiento BESS y parques solares.
- **Para quién:** empresas, fincas e industrias (y entidades públicas: Alcaldía de La Esperanza, Colegio Politécnico).
- **Promesa central (brochure):** "Más control sobre la energía de su empresa." / "Convierta su consumo en una inversión."
- **Lema:** "Energía que sostiene, soluciones que inspiran."
- **Tono:** técnico, seguro, concreto. Cifras reales en lugar de adjetivos. Usted (no tú), coherente con el brochure.

## 2. Dirección visual — "Ingeniería en campo"

Idea rectora: el sitio se siente como una **ficha técnica de ingeniería bien diseñada** puesta sobre fotografía real de obra. Nada de stock, nada de degradados "IA", nada de íconos genéricos de sol sonriente.

**Paleta (derivada del logo)**

| Token | Uso | Valor inicial |
|---|---|---|
| `--navy-900` | Fondos oscuros, texto principal | `#0B1F4A` |
| `--navy-700` | Marca, celdas del panel | `#16357A` |
| `--sun-500` | Acento principal: CTAs, cifras, rayo | `#F5A623` |
| `--sun-300` | Hover / brillos | `#FFC65C` |
| `--grid-red` | Acento mínimo (solo detalles, nunca CTA) | `#A01414` |
| `--paper` | Fondo claro "aluminio" (frío) | `#EEF1F5` |
| `--ink-muted` | Texto secundario | `#5A6478` |

Proporción: 60 % paper/blanco, 30 % navy, 10 % sun. El rojo casi no aparece.

**Tipografía**

- Display: **Archivo** (pesos 700–900, ancho expandido para titulares) — eco de las letras del logo.
- Texto: **IBM Plex Sans**.
- Datos técnicos (kWp, estado, fechas, numeración de pasos): **IBM Plex Mono**.
- Escala grande y contrastada: titulares 56–96 px en desktop, cifras protagonistas.

**Elemento firma**

- **Retícula de celdas solares**: líneas finas en diagonal como la cuadrícula del círculo del logo, usada como textura de fondo en secciones navy y como máscara de reveal en imágenes.
- **Fichas técnicas** para cada proyecto: etiqueta mono, potencia gigante (`990 kW`), estado con indicador (Culminado / En trámites / En desarrollo), alcance.
- El **rayo** del logo como único motivo gráfico de acento (separadores, cursor de progreso del proceso).

**Movimiento (Motion, antes Framer Motion)**

- Reveal suave al hacer scroll (opacidad + 12–16 px), escalonado.
- Contadores que suben una sola vez al entrar en pantalla.
- Línea del proceso que se "energiza" (se rellena en ámbar) con el scroll.
- Siempre respetar `prefers-reduced-motion`. Nada de parallax pesado ni animaciones en bucle.

**Fotografía y video**

- Solo material propio (SharePoint "18. Material fotográfico").
- Hero con video corto de obra (sin audio, 8–15 s, en bucle, con póster) y fallback en imagen.
- Tratamiento uniforme: ligero oscurecido navy sobre fotos con texto encima.

## 3. Mapa del sitio

```
/                  Inicio
/soluciones        Soluciones (empresas, fincas, industrias, BESS, parques solares, TESA 3000)
/proyectos         Portafolio con filtros por estado / tipo
/proyectos/[slug]  Ficha técnica de cada proyecto + galería
/nosotros          Empresa, misión, visión, valores, equipo
/contacto          Formulario de evaluación energética + WhatsApp + mapa
(/novedades)       Fase 2, opcional (MDX)
```

Las páginas antiguas "Soluciones Solares", "Servicios" y "Parques Solares" se fusionan en `/soluciones` (repetían contenido). El sitio anterior (teamenergysuramerica.com) solo es referencia de contenido y secciones: no se toca su dominio ni se le hacen redirecciones. El sitio nuevo se publica en Vercel con un dominio `*.vercel.app`.

### Inicio — secciones en orden

1. **Hero** con video de obra. H1: "Más control sobre la energía de su empresa." Sub: "Energía solar fotovoltaica para empresas, fincas e industrias." CTAs: "Solicitar evaluación energética" (primario) y "Ver proyectos".
2. **Franja de cifras** (contadores): kW en portafolio, proyectos, vida útil mínima de un sistema solar: 25 años (dato de la empresa, diciembre de 2026; el brochure dice "ahorro por más de 20 años"). [CONFIRMAR cifras]
3. **Por qué energía solar** — 4 beneficios: Costos predecibles, Independencia energética, Sostenibilidad, Rentabilidad comprobada. + bloque "Contexto actual" con datos UPME 2022–2030 (−10 %, 1.688 PJ, 87,22 MtCO₂, −3,27 %/año) citando la fuente.
4. **Soluciones integrales** — 6 servicios: Diagnóstico energético, Diseño e ingeniería, Suministro de equipos, Instalación especializada, Puesta en marcha, Acompañamiento técnico.
5. **Proyectos destacados** — 3–4 fichas técnicas (GD1 Tauramena 990 kW, ECO SUN 3,5 MW, GD + BESS Maní 6 MWp, Colegio Politécnico).
6. **Proceso** en 7 pasos: Evaluación → Propuesta → Ingeniería → Instalación → Pruebas → Entrega → Legalización.
7. **Entidades con las que articulamos** (logos del brochure). [CONFIRMAR lista y permisos de uso]
8. **Garantías**: Calidad garantizada · Instalación profesional · Acompañamiento continuo.
9. **CTA final**: "Convierta su consumo en una inversión." + formulario corto / WhatsApp.

## 4. Contenido

### Empresa
TEAM ENERGY SURAMÉRICA S.A.S. es una empresa colombiana dedicada a ofrecer soluciones de energía solar fotovoltaica para empresas, fincas e industrias. Diseñamos e implementamos sistemas solares a la medida, optimizando recursos y generando ahorro, eficiencia y sostenibilidad para nuestros clientes.

**Identidad:** Trabajamos cada día con el propósito de impulsar el progreso sostenible a través de la energía solar.

**Misión:** Brindar soluciones integrales de energía mediante el conocimiento, la experiencia y la innovación en sistemas solares fotovoltaicos, permitiendo que personas y empresas generen ahorros sostenibles e impulsando la transformación energética global.

**Visión:** Consolidarnos como una empresa referente en el desarrollo, ejecución y operación de proyectos energéticos sostenibles, reconocida por su excelencia humana y técnica, y por su capacidad para generar valor económico para nuestros clientes.

**Valores**
- Integridad — Actuamos con honestidad, transparencia y compromiso en cada proyecto.
- Calidad — Trabajamos con altos estándares para garantizar soluciones confiables y duraderas.
- Compromiso — Nos enfocamos en entender y superar las expectativas de nuestros clientes.
- Innovación — Buscamos constantemente nuevas tecnologías y mejores prácticas para evolucionar.
- Responsabilidad — Promovemos el uso eficiente de la energía y el cuidado del medio ambiente.

Frase de equipo (sitio anterior): "La ingeniería es nuestra profesión, hacer las cosas bien es nuestro compromiso."

### Servicios (6)
1. Diagnóstico energético — Evaluamos su consumo y operación para detectar oportunidades.
2. Diseño e ingeniería — Desarrollamos el sistema según sus necesidades y objetivos.
3. Suministro de equipos — Proveemos equipos confiables para una integración eficiente.
4. Instalación especializada — Ejecutamos el montaje con criterios técnicos y de seguridad.
5. Puesta en marcha — Realizamos pruebas y validaciones para asegurar el correcto funcionamiento.
6. Acompañamiento técnico — Brindamos soporte durante la operación y el desarrollo del sistema.

Líneas adicionales: Almacenamiento BESS · Parques solares / generación distribuida · Legalización ante el operador de red · TESA 3000 (sistema híbrido portátil). Según el afiche de la empresa: 3.000 W, entrada solar, entrada de red y salida a cargas; para viviendas, comercios, campo, obras y zonas remotas. [CONFIRMAR ficha técnica completa, precio y garantía]

### Proceso (7)
01 Evaluación — Revisamos consumo, espacio e intención del proyecto.
02 Propuesta — Presentamos una solución técnica y económica.
03 Ingeniería — Definimos dimensionamiento, equipos y alcance.
04 Instalación — Ejecutamos el montaje del sistema fotovoltaico.
05 Pruebas — Verificamos funcionamiento, seguridad y desempeño.
06 Entrega — Dejamos una solución lista para operar y generar valor.
07 Legalización — Tu proyecto listo para funcionar.

### Proyectos

| Proyecto | Alcance | Estado | Potencia |
|---|---|---|---|
| GD + BESS Maní | Diseño detallado de sistema solar de generación distribuida de 6 MWp | En desarrollo | 6.000 kW |
| ECO SUN | Diseño integral FV (diseño eléctrico, estudio de cargas, SPT, protección contra descargas atmosféricas, memorias de cálculo, unifilares, radicación y acompañamiento ante OR) | Culminado | 3.500 kW |
| GD1 Tauramena | Instalación, trámites, pruebas y puesta en marcha de generador distribuido | Culminado | 990 kW (dato de la empresa, diciembre de 2026; el brochure dice 1.000 kW) |
| Colegio Politécnico | Ingeniería, suministro, instalación, trámites, pruebas y puesta en marcha on grid | Culminado | 32 kW |
| Hotel Villamizar | Ingeniería, suministro, instalación, trámites, pruebas y puesta en marcha on grid | Culminado | 25 kW |
| Hotel Herblan | Ingeniería, suministro, instalación, trámites, pruebas y puesta en marcha on grid | Culminado | 25 kW |
| Alcaldía de La Esperanza | Ingeniería, suministro, instalación, trámites, pruebas y puesta en marcha on grid | Culminado | 12,96 kW |
| Impresión Digital | Ingeniería, suministro, instalación, trámites, pruebas y puesta en marcha on grid | Culminado | 10 kW |
| Río de Piedras | Sistema híbrido 5,68 kWp, inversor SRNE 5 kW, 2 baterías litio SRNE 100 Ah | Culminado | 5,68 kWp (dato de la empresa, diciembre de 2026; el brochure dice 2,5 kW y 5,2 kWp) |

Suma del portafolio: ≈ 10,6 MW. Culminados: ≈ 4,6 MW (estados actualizados por la empresa en diciembre de 2026). [CONFIRMAR cómo se quiere comunicar: "más de 10 MW en ingeniería y ejecución"]

Falta por proyecto: ubicación (municipio), año, fotos, sector (público / hotelero / industrial / agro).

### Contacto [CONFIRMAR el teléfono: el brochure y el sitio viejo no coinciden]

**Correo confirmado (2 de diciembre de 2026): teamenergysuramerica@gmail.com.**

| Dato | Brochure | Sitio anterior |
|---|---|---|
| Teléfono / WhatsApp | +57 320 760 6785 | +57 322 760 6774 |
| Correo | teamenergycomercial@gmail.com | teamenergysuramerica@gmail.com |

- Dirección: Calle 24 #10-77, Yopal, Casanare.
- Horario: 9:00 a. m. – 6:00 p. m. [CONFIRMAR días]
- Instagram: @teamenergysuramerica · Facebook: profile.php?id=61579110181485 · TikTok: [CONFIRMAR usuario]
- Recomendado: correo con dominio propio (p. ej. comercial@teamenergysuramerica.com).

## 5. Pendientes de material

- [ ] Carpeta "18. Material fotográfico" sincronizada con OneDrive en el PC y su ruta local anotada en `CLAUDE.md` (no se descarga a mano ni se hace pública).
- [ ] Logo en vector (SVG/AI/PDF) o PNG transparente en alta.
- [ ] Logos de entidades aliadas del brochure.
- [ ] Fotos del equipo (con permiso).
- [ ] Datos faltantes de proyectos (ubicación, año, sector).
