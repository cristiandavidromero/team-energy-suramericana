# Guía del portal Mi Team Energy

Manual del equipo para dar acceso a los clientes y cargar la información de sus proyectos. Por ahora funciona **solo en este computador**, con datos de prueba.

## Quién hace qué

| Rol | Qué hace | Dónde |
| --- | --- | --- |
| Administrador | Crea las empresas, da acceso a sus personas, crea los proyectos y asigna gestores. **No ve los datos ni los archivos de los proyectos.** | `/admin/clientes` |
| Gestor de proyectos | Carga los datos, el cronograma, los documentos y las fotos de los proyectos que tiene asignados, y decide qué ve el cliente. | `/admin/proyectos-clientes` |
| Finanzas | Registra los valores acordados, los ajustes y los pagos confirmados en la contabilidad, y decide cuándo se muestran. No ve documentos ni casos. | `/admin/pagos` |
| Soporte | Atiende los casos de los clientes. No ve documentos ni pagos. | `/admin/soporte` |
| Cliente | Consulta los proyectos visibles de su empresa y crea casos de soporte. | `/mi-team-energy` |

Una persona del equipo también puede ser cliente. En ese caso, siempre necesita la verificación en dos pasos.

## 1. Dar acceso a un cliente (administrador)

1. En **Proyectos de clientes**, use **Crear proyecto** y escriba solo el nombre. El proyecto queda en la lista; el acceso del cliente se da después, con **Acceso del cliente**.
2. El proyecto **ya es visible para el cliente** y la cuenta principal (teamenergysuramerica@gmail.com) queda asignada como gestora; no se puede quitar. El cronograma también se ve siempre; el avance total aparece cuando los pesos de las etapas suman 100 %. Lo que se cargue dentro (documentos, fotos, trámites…) sigue empezando oculto hasta marcarlo como visible.
3. En **Acceso del cliente**, **Dar acceso a una persona**: escriba el nombre y el correo **comprobado con el cliente**.
   - Si ya tiene cuenta, el acceso es inmediato.
   - Si no, recibe un correo para crear su contraseña, que vence en 72 horas.
4. En la misma pestaña, **Gestores**: asigne a más personas del equipo si hace falta. Si no aparece nadie, primero dele el rol Gestor de proyectos en **Usuarios**.

**Cambiar el nombre, suspender o eliminar:** al final de **Acceso del cliente**. Al eliminar el proyecto, sus usuarios pierden el acceso (sus cuentas quedan). La sección **Clientes** ya no existe: todo está en **Proyectos de clientes**.

Para quitar el acceso de una persona, use **Quitar**. Para cortar el acceso de toda la empresa, use **Suspender el acceso**. Ninguno de los dos borra información.

**Eliminar (para siempre, no se puede deshacer):**
- **Eliminar proyecto** (administrador; en la ficha de la empresa, en la lista de **Proyectos de clientes** y al final de cada proyecto; no pide el código otra vez): borra el proyecto con sus etapas, documentos, fotos, soporte y generación, también los archivos guardados. **No se puede si tiene pagos**, porque los pagos nunca se borran: en ese caso, ocúltelo.
- **Eliminar empresa** (al final de la ficha): solo cuando ya no tiene proyectos. Borra la empresa y sus invitaciones; sus usuarios conservan la cuenta, sin esa empresa.
- **Cuentas sin roles:** no se pueden crear ni dejar sin roles. Si a un cliente se le quita su último proyecto (o se elimina el proyecto) y no tiene otro rol, su cuenta se elimina sola.
- **Eliminar cuenta** (en **Usuarios** → **Cambiar el acceso**): la persona no vuelve a ingresar y se borran su correo, contraseña, roles, empresas y proyectos asignados. Su nombre queda en la auditoría y en lo que hizo. El correo queda libre para invitarla otra vez. Nadie puede eliminar su propia cuenta ni la del último administrador activo.

Todo queda en la auditoría.

## 2. Cargar el proyecto (gestor)

Todo lo nuevo empieza **oculto**. El cliente ve algo solo cuando están visibles el proyecto, el registro y, si lo necesita, su archivo.

1. **Datos:** escriba el estado y, si los tiene comprobados, la ubicación, la potencia con su unidad y las características técnicas. Guarde y pulse **Mostrar al cliente**.
2. **Cronograma** (basado en la plantilla de la empresa «6. Plantilla_Cronograma_Actividades_Construccion.xlsx»):
   - Un proyecto nuevo trae las **4 fases y 27 actividades** de la plantilla, con su responsable, **sin fechas**.
   - **Agregar una actividad:** elija la fase y pulse **Agregar a esta fase**; aparece al final de esa fase.
   - Escriba en cada actividad el inicio previsto y el **Nº días** (calcula el fin). Borre lo que no aplique (por ejemplo, el banco de baterías) y guarde.
   - Cada actividad tiene fase, responsable (Team Energy, Team Energy y cliente, o Cliente), inicio previsto, **Nº días** (calcula el fin), avance e inicio y fin reales.
   - El **estado** se calcula solo: Sin empezar, En proceso, Completado o **Atrasado** (pasó el fin previsto y no está al 100 %).
   - **El peso es automático:** cada fase conserva su peso de la plantilla (fase 1: 20 %, fase 2: 8 %, fase 3: 48 %, fase 4: 24 %) y lo reparte por igual entre sus actividades. Al agregar o quitar una actividad, el peso de su fase se reparte de nuevo. El avance total es la suma de peso × avance.
   - Con avance, la actividad necesita la fecha real de inicio; al 100 %, la de fin.
   - El cliente ve el resumen por estado, el diagrama de barras con la línea de hoy y las actividades por fase.
3. **Bitácora** (hoja «Bitácora» de la plantilla; solo la ve el equipo): cada día de trabajo con fecha, actividad, número de personas, horas por persona y, si aplica, módulos y potencia instalada (kWp). El panel calcula las horas-hombre, los rendimientos (módulos/HH, kWp/HH, kWp por persona y día) y los totales. Un registro equivocado se quita y se agrega de nuevo.
4. **Documentos, legalización, certificaciones, equipos, garantías y fotos:** pulse **Agregar**, guarde los datos y, en la siguiente pantalla, suba el archivo.
5. Muestre el archivo (**Mostrar**) y después el registro (**Mostrar al cliente**).
6. Revise todo en **Vista previa** antes de avisarle al cliente.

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
- La conexión automática de "Mi generación" con cada fabricante llegará con el piloto (D15).

### Si otra persona guarda al mismo tiempo

El panel no reemplaza lo que usted escribió. Le avisa y le deja copiar sus cambios antes de abrir los datos nuevos.

## 3. Pagos (Finanzas)

1. En **Pagos**, abra el proyecto y registre los movimientos tal como están en la contabilidad: valor acordado, ajustes (pueden ser negativos) y pagos confirmados.
2. **Un movimiento no se edita ni se borra.** Si se equivoca, use **Anular**: se registra el mismo valor con signo contrario y se conservan los dos.
3. Cuando todo coincida con la contabilidad, pulse **Mostrar los pagos**.
4. El cliente solo los ve si, además, un administrador marcó en **Clientes** que esa persona **puede ver los pagos**. Hágalo solo cuando la empresa lo pida.

El portal dice que es información de referencia y que no es un estado de cuenta oficial. **No recibe pagos.**

## 4. Soporte

- El cliente crea un caso desde su proyecto. El equipo de soporte recibe un correo con el número y un enlace, sin el texto.
- En **Soporte**, filtre por estado y por persona asignada. En cada caso puede cambiar el estado, la prioridad y la persona asignada; cada cambio queda en el historial.
- **Nota interna:** marque la casilla para que el cliente no la vea. Las respuestas sin esa casilla le llegan al cliente con un aviso por correo.
- Si pone el caso en "Esperando al cliente" o "Resuelto" y el cliente responde, vuelve a quedar abierto. Un caso cerrado no recibe respuestas del cliente.
- El cliente ve "Team Energy" en lugar del nombre de cada persona del equipo.
- **Emergencias:** el portal le pide al cliente llamar a la línea 123 y después a Team Energy. La empresa debe definir sus horarios y su canal de emergencias (D13).
- Los clientes todavía no pueden adjuntar archivos: falta elegir el antivirus (D11).

## 5. Mantenimiento (gestor)

Es un módulo más del proyecto. Registre cada visita con su fecha, tipo y estado. Las visitas programadas aparecen al cliente como **próximas visitas**; las realizadas, en el **historial**. Puede adjuntar el informe en PDF o una foto.

## 6. Generación (gestor)

Por ahora, la generación se carga con archivos. La conexión automática con la plataforma del fabricante llegará con el proyecto piloto.

1. En el proyecto, abra **Generación** y descargue la plantilla: una fila por día, con la fecha y la energía en kWh.
2. Agregue una **fuente** por inversor o por planta, como la muestre el fabricante.
3. Exporte los datos diarios de la plataforma del fabricante, páselos a la plantilla y cárguelos.
   - Un día que ya existe con el mismo valor no cambia. Con otro valor, no se cambia salvo que marque **Reemplazar**: úselo solo para corregir.
   - Se rechazan los días futuros, los valores imposibles para la potencia del proyecto y las filas dudosas. Cada rechazo dice la fila y el motivo.
4. Compare los totales con la plataforma del fabricante y pulse **Mostrar al cliente**.

El cliente ve los últimos 30 días, el mes y el total. Un día sin lectura aparece como «Sin datos», nunca como 0, y si los datos tienen más de tres días se le avisa.

## 7. Lo que ve el cliente

- La pantalla principal muestra la placa del proyecto, el avance, cada fase con cuántas actividades se completaron y los accesos a cada módulo.
- En **Mi cuenta** puede cerrar sus otras sesiones, cambiar la contraseña y activar la verificación en dos pasos, que es opcional para los clientes y la recomendamos.
- Si escribe la dirección de otro proyecto, ve "no encontrada", igual que si no existiera.

## Pendiente antes de usarlo con clientes reales

- Crear el almacén privado de Vercel Blob. **Sin él, los archivos privados no funcionan en internet.**
- Elegir un servicio de antivirus (D11). Hasta entonces, solo el equipo sube archivos.
- Definir los pesos de las etapas (D10), la política de datos y cuánto tiempo se conservan los archivos.
- Probar los correos reales de invitación.
