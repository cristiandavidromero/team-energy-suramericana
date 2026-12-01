# Cómo editar los artículos técnicos de la Academia

> **Con el CMS activo, cambiar estos archivos no cambia el sitio:** use el panel. Esta guía solo sirve cuando el sitio usa los archivos.

Los cursos tienen su guía en `content/cursos/_LEEME.md`, y los videos, en `content/videos/_LEEME.md`.

Cada capítulo es un archivo `.md` de esta carpeta. Puede editarlo con el Bloc de notas, VS Code o directamente en GitHub. Al guardarlo, use la codificación UTF-8 para conservar las tildes.

Los archivos que empiezan con `_`, como esta guía y la plantilla, no aparecen en el sitio.

## Cambiar un capítulo

1. Abra el archivo y cambie el texto.
2. Actualice la fecha de `revisado` (año-mes-día).
3. Guarde el archivo y publique el sitio.

## Agregar un capítulo

1. Copie `_plantilla.md` en esta misma carpeta.
2. Póngale un nombre como `04-mantenimiento-del-sistema.md`:
   - El número define el orden y no se puede repetir entre capítulos publicados.
   - El resto del nombre define la dirección de la página: `/academia/articulos/mantenimiento-del-sistema`.
   - Use minúsculas y guiones, sin tildes, eñes ni espacios.
3. Escriba el contenido.
4. Cambie `publicado: false` por `publicado: true`.
5. Guarde el archivo y publique el sitio.

La portada, los índices, los enlaces entre capítulos y el mapa del sitio para buscadores se actualizan solos al publicar.

## Ocultar o reordenar capítulos

- **Ocultar:** cambie `publicado: true` por `publicado: false`. Antes, revise que otro capítulo no tenga un enlace a esa página.
- **GitHub:** `publicado: false` oculta el contenido en el sitio, pero no en GitHub. Si el repositorio es público, cualquiera puede ver los borradores que se suban.
- **Reordenar:** cambie solo el número al inicio del nombre del archivo. Si cambia el resto del nombre, también cambia la dirección de la página y los enlaces anteriores dejan de funcionar.

## Datos al inicio del archivo

| Dato | Para qué sirve |
| --- | --- |
| `titulo` | Título del capítulo |
| `resumen` | Texto de la portada y de los buscadores |
| `publicado` | `true` lo muestra y `false` lo oculta |
| `revisado` | Fecha de la última revisión, por ejemplo `"2026-12-01"` |
| `diagrama` | Opcional. Dibujo de la portada: `sistema`, `dia-solar` o `tipos` |
| `fuentes` | Lista de fuentes con `titulo` y `url`. Si no hay, escriba `fuentes: []` |

Deje los textos entre comillas. Si necesita comillas dentro del texto, use « ».

## Formato del texto

| Para poner | Escriba |
| --- | --- |
| Subtítulo (aparece en el índice) | `## Subtítulo` |
| Subtítulo menor | `### Subtítulo menor` |
| Negrita | `**texto**` |
| Lista | `- texto` |
| Lista numerada | `1. texto` |
| Nota destacada | `> texto` |
| Enlace | `[texto](https://ejemplo.com)` |
| Enlace a otra página del sitio | `[texto](/contacto)` |
| Foto | `![Descripción de la foto](/media/academia/foto.webp)` |
| Video de YouTube | `![Título del video](https://youtu.be/CODIGO)` |
| Diagrama | `![Descripción del diagrama](diagrama:sistema)` |

También puede usar tablas; copie el formato de las que hay en el capítulo 2.

- **Fotos:** guárdelas en `public/media/academia/`. Use fotos propias de la empresa, en formato WebP o JPG y de máximo 2400 px de ancho. La descripción es obligatoria porque la usan las personas con lectores de pantalla.
- **Fotos, videos y diagramas:** déjelos en su propia línea, con una línea vacía antes y otra después.

## Antes de publicar

- No invente cifras. Incluya la fuente de los datos técnicos y de las normas.
- Revise el capítulo 2 cada vez que cambien las reglas de la CREG.
- Si hay un error de formato en un capítulo, la publicación se detiene. El mensaje indica qué archivo debe corregir.
