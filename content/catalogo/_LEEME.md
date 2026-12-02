# Cómo editar el catálogo TESA

> **Con el CMS activo, cambiar estos archivos no cambia el sitio:** use el panel. Esta guía solo sirve cuando el sitio usa los archivos.

Cada producto es un archivo `.md` de esta carpeta. Puede editarlo con el Bloc de notas, VS Code o directamente en GitHub. Al guardarlo, use la codificación UTF-8 para conservar las tildes.

Los archivos que empiezan con `_`, como esta guía y la plantilla, no aparecen en el sitio.

## Cambiar un producto

1. Abra el archivo y cambie los datos.
2. Actualice la fecha de `revisado` (año-mes-día).
3. Guarde el archivo y publique el sitio.

## Agregar un producto

1. Cree una carpeta para sus fotos en `public/media/catalogo/`, por ejemplo `tesa-5000`.
2. Copie `_plantilla.md` en esta misma carpeta.
3. Póngale un nombre como `02-tesa-5000.md`:
   - El número define el orden y no se puede repetir entre productos publicados.
   - El resto del nombre define la dirección de la página: `/catalogo/tesa-5000`.
   - Use minúsculas y guiones, sin tildes, eñes ni espacios.
4. Complete los datos y cambie `publicado: false` por `publicado: true`.
5. Guarde el archivo y publique el sitio.

La portada, los botones para cotizar y el mapa del sitio para buscadores se actualizan solos al publicar.

## Ocultar o reordenar productos

- **Ocultar:** cambie `publicado: true` por `publicado: false`.
- **GitHub:** `publicado: false` oculta el contenido en el sitio, pero no en GitHub. Si el repositorio es público, cualquiera puede ver los borradores que se suban.
- **Reordenar:** cambie solo el número al inicio del nombre del archivo.

## Datos del producto

Respete los espacios al inicio de las líneas, como en la plantilla. Deje los textos entre comillas; si necesita comillas dentro del texto, use « ».

| Dato | Para qué sirve |
| --- | --- |
| `nombre`, `tipo` y `resumen` | Textos principales |
| `publicado` | `true` lo muestra y `false` lo oculta |
| `revisado` | Fecha de la última revisión, por ejemplo `"2026-12-01"` |
| `destacado` | Opcional. Cifra grande, con `valor`, `unidad` y `dato` (qué significa) |
| `precio` | Opcional. Solo números, por ejemplo `1500000`. Si no está, aparece "Precio por cotización" |
| `caracteristicas` y `usos` | Listas; si no hay datos, use `[]` |
| `entradas` y `salidas` | Dibujan el esquema de conexión. Se muestra solo si las dos listas tienen datos |
| `ficha` | Tabla técnica: cada fila lleva `dato` y `valor`. Si no hay, use `[]` |
| `fotos` | Al menos una foto, con `archivo` y `descripcion`. La primera es la principal |
| `nota_fotos` | Opcional. Texto debajo de las fotos |
| `pdf` | Opcional. Ficha técnica para descargar, guardada en la carpeta de fotos del producto |

Debajo de la segunda línea de `---` puede agregar más texto. El formato es el mismo de la Academia: vea `content/academia/_LEEME.md`.

## Antes de publicar

- **No invente datos.** Use la ficha técnica del fabricante o pruebas de la empresa, y deje fuera lo que no esté confirmado.
- **Precio:** escriba el valor total que paga el cliente, con todos los impuestos, y manténgalo actualizado.
- **Fotos:** use fotos reales del producto que se entrega, en WebP o JPG y de máximo 2400 px de ancho.
- Si hay un error de formato o falta una foto, la publicación se detiene y el mensaje indica qué debe corregir.
