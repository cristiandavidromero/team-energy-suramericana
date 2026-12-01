# Inventario de textos del sitio

Actualizado el 1 de diciembre de 2026, al terminar la fase 3. Dice dónde se edita cada texto con el CMS activo. Para usar el panel, vea `docs/guia-cms.md`.

## 1. Se editan en el panel

| Contenido | Lugar en el panel | Tipo interno |
| --- | --- | --- |
| Proyectos | Proyectos | `proyecto` |
| Teléfono, correo público, dirección, horario, redes, descripción, temas para buscadores y llamado del pie de página | Datos de la empresa | `empresa` |
| Portada, cifras, calculadora (introducción), contexto UPME con sus fuentes, servicios, videos, proceso y garantías | Inicio | `pagina_inicio` |
| Líneas de servicio y tipos de cliente | Soluciones | `pagina_soluciones` |
| Introducción de los proyectos, también en el Inicio | Página de proyectos | `pagina_proyectos` |
| Empresa, misión, visión, valores, video, frase y personas del equipo | Nosotros y equipo | `pagina_nosotros` |
| Textos y foto de contacto | Contacto | `pagina_contacto` |
| Entidades y sus logos | Entidades | `entidades` |
| Valores de la calculadora | Calculadora | `calculadora` |
| Productos y portada del catálogo | Productos y Página del catálogo | `producto`, `pagina_catalogo` |
| Artículos, videos, cursos y portadas | Artículos, Videos educativos, Cursos y Páginas de la Academia | `articulo`, `video`, `curso`, `pagina_academia` |
| Comparaciones de facturas, método y aviso | Comparaciones de facturas y Página de resultados | `resultado`, `pagina_resultados` |
| Noticias y testimonios (nuevos, sin contenido) | Noticias, Página de noticias y Testimonios | `noticia`, `pagina_noticias`, `testimonio` |
| Título y descripción para buscadores | En cada página. Los del Inicio están en Datos de la empresa y los de una ficha salen de su título y resumen | |

Los campos, los límites y los datos privados están en `lib/cms/page-fields.ts` y `lib/cms/collection-fields.ts`.

## 2. Se calculan solos

- Número de proyectos, estados, nombres y potencias, también en el Inicio y en la cinta de proyectos.
- Promedios y porcentajes de las facturas.
- Resultados de la calculadora, tiempo de lectura e índice de los artículos.
- Cierre de las inscripciones de los cursos.

## 3. Siguen en el código

| Texto | Lugar | Motivo |
| --- | --- | --- |
| Menú, botones principales, nombres de la empresa y correo de respaldo de los formularios | `content/site.ts` | Afectan las direcciones del sitio, los datos legales o el destino de las solicitudes |
| Textos de los formularios y autorizaciones de datos | `components/contact/`, `components/courses/` y sus validaciones | Las autorizaciones son textos legales. Cada cambio necesita aprobación y debe conservar la versión que aceptó cada persona (fase 4, con la política de datos) |
| Aviso de la calculadora: «Estimación indicativa…» | `components/sections/savings-calculator.tsx` | Siempre debe aparecer con los resultados |
| Etiquetas de fichas, filtros, botones cortos, estados, errores y textos para lectores de pantalla | Componentes | No cambian con el negocio |
| «Nuestra empresa», «Misión», «Visión», «Nuestros valores», «Lo que dicen nuestros clientes» y otros títulos fijos | Componentes | Son parte de la estructura de las páginas |
| Mensajes prellenados para cotizar productos o preguntar por cursos | `lib/company.ts` y `components/courses/training-form.tsx` | Incluyen el nombre del producto o del curso |
| Diagramas de la Academia | `components/academia/diagrams.tsx` | El texto y el dibujo deben cambiar juntos |
| Imagen al compartir el sitio | `app/opengraph-image.png` | Es una imagen fija |

## 4. Textos que pueden quedar desactualizados

Se editan en el panel, pero no cambian solos:

1. **«Del diseño de 6 MWp a la puesta en marcha de 990 kW»**, en el Inicio. Depende de Maní y de Tauramena.
2. **La unidad «MWp» del segundo recuadro del Inicio.** La ficha de Maní dice **6.000 kW (6 MW)**. No significan lo mismo: la empresa debe confirmar cuál es correcto (decisión D5).
3. **Las fotos de los recuadros y los textos de los videos del Inicio.** Por ejemplo, un video dice «990 kW».
4. **«25 años» aparece dos veces en el Inicio:** en el recuadro y en «Rentabilidad comprobada».
5. **La dirección de la oficina aparece en la descripción para buscadores de Contacto.** La ciudad también está en otros textos, como la portada y la foto de la oficina.
