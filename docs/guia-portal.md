# Guía del portal Mi Team Energy

Manual del equipo para dar acceso a los clientes y cargar la información de sus proyectos. Por ahora funciona **solo en este computador**, con datos de prueba.

## Quién hace qué

| Rol | Qué hace | Dónde |
| --- | --- | --- |
| Administrador | Crea las empresas, da acceso a sus personas, crea los proyectos y asigna gestores. **No ve los datos ni los archivos de los proyectos.** | `/admin/clientes` |
| Gestor de proyectos | Carga los datos, el cronograma, los documentos y las fotos de los proyectos que tiene asignados, y decide qué ve el cliente. | `/admin/proyectos-clientes` |
| Cliente | Consulta los proyectos visibles de su empresa. No puede cambiar nada. | `/mi-team-energy` |

Una persona del equipo también puede ser cliente. En ese caso, siempre necesita la verificación en dos pasos.

## 1. Dar acceso a un cliente (administrador)

1. En **Clientes**, confirme su identidad con un código de su aplicación.
2. Cree la empresa con su nombre.
3. Abra la empresa y cree el proyecto. **Empieza oculto.**
4. En el proyecto, pulse **Asignar al proyecto** junto al gestor. Si no aparece nadie, primero dele el rol Gestor de proyectos en **Usuarios**.
5. En **Dar acceso a una persona**, escriba el nombre y el correo **comprobado con el cliente**. Esa persona verá todos los proyectos visibles de la empresa.
   - Si ya tiene cuenta, el acceso es inmediato.
   - Si no, recibe una invitación que vence en 72 horas.

Para quitar el acceso de una persona, use **Quitar**. Para cortar el acceso de toda la empresa, use **Suspender el acceso**. Ninguno de los dos borra información.

## 2. Cargar el proyecto (gestor)

Todo lo nuevo empieza **oculto**. El cliente ve algo solo cuando están visibles el proyecto, el registro y, si lo necesita, su archivo.

1. **Datos:** escriba el estado y, si los tiene comprobados, la ubicación, la potencia con su unidad y las características técnicas. Guarde y pulse **Mostrar al cliente**.
2. **Cronograma:** escriba el peso de cada etapa. **Los pesos deben sumar 100 %** y salir de un acuerdo con la empresa: no los invente. Con el avance de cada etapa, el portal calcula el avance total. Las fechas deben salir de documentos reales.
   - Una etapa con avance necesita la fecha real de inicio.
   - Al 100 % necesita la fecha real de fin.
3. **Documentos, legalización, certificaciones, equipos, garantías y fotos:** pulse **Agregar**, guarde los datos y, en la siguiente pantalla, suba el archivo.
4. Muestre el archivo (**Mostrar**) y después el registro (**Mostrar al cliente**).
5. Revise todo en **Vista previa** antes de avisarle al cliente.

### Archivos

- PDF o fotos JPG, PNG o WebP de hasta 20 MB. Los equipos solo aceptan PDF y las fotos, solo imágenes.
- Cada archivo nuevo es **otra versión** y empieza oculto. Las anteriores se conservan. Para reemplazar un documento, muestre la nueva versión y oculte la anterior.
- Las fotos pierden sus datos ocultos, como la ubicación del celular.
- Un PDF con funciones que un plano no necesita (programas, archivos adjuntos o contraseña) se rechaza y se borra. **Esta revisión no es un antivirus:** suba solo archivos de confianza.
- Cada vez que alguien abre o descarga un archivo, queda registrado. Las últimas 20 entregas aparecen en cada registro.

### Lo que el portal no hace

- **No declara que un proyecto cumple el RETIE** ni otra norma. Solo muestra los documentos que usted carga.
- Una certificación **emitida** necesita su fecha y un soporte visible. Sin el soporte, el cliente no la ve.
- Una garantía y un documento sin archivo visible tampoco se muestran.
- "Mi generación", soporte, pagos y mantenimiento llegarán en otras fases.

### Si otra persona guarda al mismo tiempo

El panel no reemplaza lo que usted escribió. Le avisa y le deja copiar sus cambios antes de abrir los datos nuevos.

## 3. Lo que ve el cliente

- La pantalla principal muestra la placa del proyecto, el avance y las etapas (si el cronograma es visible) y los accesos a cada módulo.
- En **Mi cuenta** puede cerrar sus otras sesiones, cambiar la contraseña y activar la verificación en dos pasos, que es opcional para los clientes y la recomendamos.
- Si escribe la dirección de otro proyecto, ve "no encontrada", igual que si no existiera.

## Pendiente antes de usarlo con clientes reales

- Crear el almacén privado de Vercel Blob. **Sin él, los archivos privados no funcionan en internet.**
- Elegir un servicio de antivirus (D11). Hasta entonces, solo el equipo sube archivos.
- Definir los pesos de las etapas (D10), la política de datos y cuánto tiempo se conservan los archivos.
- Probar los correos reales de invitación.
