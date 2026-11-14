# Fotos asignadas provisionalmente a proyectos

Las tomas de dron de la carpeta **"CEREBROS MARKETING"** no indicaban de qué obra eran. A pedido de la gerencia, se asignaron **por tipo de obra** para que ningún proyecto quedara sin fotos. Esta lista sirve para revisar y corregir.

Los números corresponden a la hoja `docs/previews/fotos-dron-sin-proyecto.jpg`, numerada del 1 al 32.

| Proyecto | Fotos asignadas (n.º de la hoja) | Criterio |
|---|---|---|
| ECO SUN | 17, 10, 22 | Planta rural (proyecto de 3,5 MW) |
| Colegio Politécnico | 1, 4, 8 | Edificación urbana grande con varias cubiertas |
| Hotel Villamizar | 5, 6, 9 | Cubiertas urbanas |
| Hotel Herblan | 2, 3, 7 | Cubiertas urbanas |
| Alcaldía de La Esperanza | 28, 29, 31 | Casco urbano, teja roja |
| Impresión Digital | 26, 30, 32 | Local comercial |
| Río de Piedras | 11, 13, 15, 16 | Cubierta rural (sistema híbrido de finca) |

**Sin usar:** 12, 14, 18, 19, 20, 21, 23, 24, 25 y 27. En su mayoría son paisajes o tomas repetidas.

**Videos:**
- **DJI_0026** (montaje con grúa): en la ficha de **GD1 Tauramena** y en la sección "En obra" del Inicio.
- **DJI_0900** (dron sobre cubiertas urbanas): provisional en la ficha de **Colegio Politécnico** y en "En obra" del Inicio.
- **C3523 + C3524** (presentador en cubierta, con voz): en **Nosotros**, unidos en un solo clip vertical.
- **Vuelo de GD Tauramena** (2026_09_20_15_37_48): en "En obra" del Inicio.

**Además:**
- GD1 Tauramena y GD + BESS Maní tienen su propio material. No son provisionales.

## Cómo corregir

1. Dígale a Claude Code, por ejemplo: *"Las fotos 1 a 9 son del Hotel Villamizar y las 26 a 32 de Impresión Digital"*.
2. Las fotos se cambian en `content/media.ts` (bloque `projectGalleries`). Las que aún no estén procesadas se agregan en `scripts/media-manifest.mjs` y se ejecuta `npm run media`.
