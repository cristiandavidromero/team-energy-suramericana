# Cómo editar los cursos y capacitaciones

> **Con el CMS activo, cambiar estos archivos no cambia el sitio:** use el panel. Esta guía solo sirve cuando el sitio usa los archivos.

Cada curso es un archivo `.md` de esta carpeta. Puede editarlo con el Bloc de notas, VS Code o directamente en GitHub. Al guardarlo, use la codificación UTF-8 para conservar las tildes.

Los archivos que empiezan con `_` no son cursos reales. `_00-ejemplo.md` solo se ve en su computador mientras no haya cursos publicados; no sale en internet.

## Agregar un curso

1. Copie `_plantilla.md` y póngale un nombre como `01-nombre-del-curso.md`, en minúsculas y sin tildes, eñes ni espacios. El número define el orden y el resto, la dirección: `/academia/cursos/nombre-del-curso`.
2. Complete los datos y deje los textos entre comillas.
3. Cambie `publicado: false` por `publicado: true`.
4. Guarde el archivo y publique el sitio.

Para una nueva fecha del mismo curso, cree otro archivo con otro nombre, por ejemplo `02-nombre-del-curso-mayo.md`. Así no se mezclan las solicitudes.

## Cerrar, ocultar o reordenar

- **Cierre automático:** las inscripciones se cierran al terminar el día de `cierre`, hora de Colombia. La página puede tardar un poco más de una hora en mostrarlo, pero el formulario deja de aceptar solicitudes a tiempo.
- **Cerrar antes** (por ejemplo, si se llenan los cupos): cambie `inscripciones` a `"cerradas"` y publique el sitio. **El sitio no cuenta los inscritos.**
- **Ocultar:** cambie `publicado` a `false` y publique el sitio. Si el repositorio de GitHub es público, cualquiera puede ver los borradores que se suban.
- **Reordenar:** cambie solo el número al inicio del nombre del archivo.

## Datos del curso

| Dato | Qué escribir |
| --- | --- |
| `modalidad` | `"Presencial"`, `"Virtual"` o `"Presencial y virtual"` |
| `inicio`, `fin` y `cierre` | Fechas, por ejemplo `"2027-02-15"`. `fin` es opcional |
| `inscripciones` | `"abiertas"` o `"cerradas"` |
| `cupos` | Opcional. Cupo total, no los disponibles |
| `precio` | Opcional. Precio total por persona, con impuestos y sin puntos: `250000`. Si es gratis, escriba `0`. Sin este dato aparece "Precio por confirmar" |
| `dirigido_a`, `temario`, `requisitos` e `incluye` | Listas. Si no hay datos, escriba `[]` |

Debajo de la segunda línea de `---` puede agregar más texto. El formato está en `content/academia/_LEEME.md`.

## Cómo funcionan las solicitudes

Cada formulario enviado llega al mismo correo que las solicitudes de contacto. **Es una preinscripción:** no cobra, no asigna el cupo y no envía un correo automático a la persona. Su equipo debe:

1. responder a la persona y confirmar si hay cupo;
2. enviarle las condiciones y la forma de pago;
3. anotar a los inscritos y cerrar las inscripciones cuando se llenen los cupos.

El sitio no guarda una lista de inscritos. Las solicitudes tienen datos personales: no las guarde en la carpeta del proyecto ni las suba a GitHub.

## Antes de publicar

- No invente fechas, precios, instructores ni certificados.
- Ofrezca una certificación solo si la empresa puede entregarla. Explique quién la expide y para qué sirve.
- Defina por escrito las condiciones de pago, cancelación, cambios de fecha y devoluciones.
