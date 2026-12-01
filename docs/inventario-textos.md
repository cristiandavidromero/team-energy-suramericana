# Inventario de textos del sitio

Revisado el 1 de diciembre de 2026, al terminar la fase 2. Dice dónde está cada texto y qué pasará con él en la fase 3. Los proyectos ya pasaron al CMS y no aparecen aquí.

**Cómo leerlo**

- **CMS:** el equipo podrá editarlo desde el panel.
- **Automático:** se calcula con los datos del CMS.
- **Código:** texto corto de la interfaz, como botones, errores y etiquetas para lectores de pantalla. No cambia con el negocio.

## 1. Textos que ya están en archivos

| Archivo | Contenido | Destino |
| --- | --- | --- |
| `content/home.ts` | Portada, por qué solar, cifras UPME y su fuente, servicios, introducción de proyectos, proceso y garantías | CMS |
| `content/solutions.ts` | Líneas de servicio, qué incluye cada una, proyectos relacionados y públicos | CMS |
| `content/about.ts` | Empresa, propósito, misión, visión, valores y frase del equipo | CMS |
| `content/entities.ts` | Introducción, nombres y logos de las entidades | CMS |
| `content/site.ts` | Teléfono, correo, dirección, horario, redes, mensaje de WhatsApp, frase y descripción | CMS |
| `content/site.ts` | Menú y direcciones de las páginas | Código: si se cambian, se pueden romper enlaces |
| `content/catalog.ts` y `content/catalogo/` | Portada del catálogo y productos | CMS |
| `content/academy.ts`, `content/academia/`, `content/videos/` y `content/cursos/` | Textos de la Academia, artículos, videos y cursos | CMS |
| `content/results.ts` y `content/resultados/` | Textos y comparaciones de facturas | CMS. Los porcentajes siguen siendo automáticos |
| `content/calculator.ts` | Tarifa, cobertura, horas solares, rendimiento, panel, área, emisiones y límites | CMS, con límites y fuente. Las fórmulas siguen en el código |
| `content/media.ts` | Videos del Inicio y de Nosotros, y fotos por tipo de cliente | CMS |

## 2. Textos que están dentro de las páginas

Los textos que pasarán al CMS en la fase 3:

| Lugar | Texto actual | Archivo |
| --- | --- | --- |
| Inicio, impacto | «Energía que ya está generando en los Llanos.» | `components/sections/home-impact.tsx` |
| Inicio, impacto | «Del diseño de 6 MWp a la puesta en marcha de 990 kW: ingeniería propia, de Casanare para Colombia.» **Ver la sección 3.** | `components/sections/home-impact.tsx` |
| Inicio, impacto | «Generador distribuido» en el recuadro de Tauramena | `components/sections/home-impact.tsx` |
| Inicio, impacto | «Hoteles, colegios, alcaldías, empresas y parques de generación distribuida.» | `components/sections/home-impact.tsx` |
| Inicio, impacto | «Vida útil mínima de un sistema solar», «25 años» y «Retorno de inversión en el corto plazo.» | `components/sections/home-impact.tsx` |
| Inicio, impacto | «Empresas, fincas e industrias» y «¿Cuánto podría ahorrar su empresa?» | `components/sections/home-impact.tsx` |
| Inicio, calculadora | Título e introducción | `components/sections/home-calculator.tsx` |
| Inicio, segmentos | «Para quién trabajamos» y «Una solución para cada operación.» | `app/(site)/page.tsx` |
| Inicio, servicios | Frase «También desarrollamos…» | `components/sections/home-services.tsx` |
| Inicio, videos | «Así trabajamos en campo.» y su introducción | `components/sections/home-videos.tsx` |
| Contacto | Título e introducción | `app/(site)/contacto/page.tsx` |
| Pie de página | «Hablemos de energía» y «Convierta su consumo en una inversión.» | `components/layout/site-footer.tsx` |
| Buscadores | Título y descripción de cada página (`metadata`) | `app/(site)/**/page.tsx` |
| Google, datos de la empresa | Temas que conoce la empresa (`knowsAbout`) | `components/seo/organization-jsonld.tsx` |
| Imagen al compartir el sitio | Imagen fija | `app/opengraph-image.png` |

**Automático, ya listo:** número de proyectos, nombres, estados y potencias del Inicio, y la cinta de proyectos. La sección 3 explica la única excepción.

**Siguen en el código:**

- Etiquetas de las fichas, filtros, botones, menús, estados y mensajes de error.
- Textos para lectores de pantalla.
- Diagramas de la Academia: el texto y el dibujo deben cambiar juntos.
- Autorizaciones de datos de los formularios. Son textos legales: cada cambio necesita aprobación y debe conservar la versión que aceptó cada persona. Se definirán con la política de datos (fase 4).

## 3. Textos que pueden quedar desactualizados

Estas frases no cambian aunque se editen los proyectos en el CMS:

1. **«Del diseño de 6 MWp a la puesta en marcha de 990 kW».** Depende de Maní y de Tauramena.
2. **«MWp» en el recuadro de Maní.** El número viene del CMS, pero la unidad está escrita en la página. La ficha dice **6.000 kW (6 MW)** y el Inicio, **6 MWp**. No significan lo mismo: la empresa debe confirmar cuál es correcto (decisión D5).
3. **Los recuadros de Tauramena y Maní** usan fotos fijas, que no cambian al editar sus galerías. Si un proyecto se oculta, desaparece su recuadro, pero **no la frase del punto 1**. Si cambia la dirección de uno, su recuadro también desaparece.

Hasta pasar esta sección al CMS, revise el Inicio cada vez que cambie, oculte o mueva de dirección Maní o Tauramena.
