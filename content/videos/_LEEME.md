# Cómo editar los videos educativos

> **Con el CMS activo, cambiar estos archivos no cambia el sitio:** use el panel. Esta guía solo sirve cuando el sitio usa los archivos.

Cada video es un archivo `.md` de esta carpeta. Los archivos que empiezan con `_` no aparecen en el sitio. Al guardarlos, use la codificación UTF-8 para conservar las tildes.

## Agregar un video

1. Suba el video al canal de YouTube de la empresa como **público** o **no listado**. Compruebe que se pueda insertar en otros sitios y agregue subtítulos.
2. Copie `_plantilla.md` y póngale un nombre como `01-como-funciona-un-panel.md`, en minúsculas y sin tildes, eñes ni espacios. El número define el orden.
3. Escriba el título y el resumen, y pegue el enlace en `youtube`. Sirven los enlaces de `youtu.be`, `youtube.com/watch?v=` y `youtube.com/shorts/`.
4. Cambie `publicado: false` por `publicado: true`.
5. Guarde el archivo y publique el sitio.

- **Ocultar:** cambie `publicado` a `false` y publique el sitio. Si el repositorio de GitHub es público, cualquiera puede ver el archivo. El video seguirá en YouTube.
- **Reordenar:** cambie solo el número al inicio del nombre.

Use videos propios de la empresa o con permiso para publicarlos. Antes de publicarlos, pida al equipo técnico que revise su contenido.
