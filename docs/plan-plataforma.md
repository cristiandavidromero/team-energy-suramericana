# Plan de la plataforma Team Energy

Administrador de contenidos (CMS), portal de clientes **Mi Team Energy** y programa de referidos.

- **Fecha:** 1 de diciembre de 2026
- **Estado:** aprobado el 1 de diciembre de 2026. La fase 0 está lista, excepto hacer privado el repositorio (D3, recomendado). **Las fases 1 a 6 están aprobadas (falta la capacitación del CMS; referidos sigue cerrado hasta D14). La base sin marca de la fase 7 está aprobada, en local; el piloto con la API de un fabricante depende del inventario de inversores (D15). La fase 8 está preparada y probada en un entorno de pruebas en la nube (Neon gratis y los dos almacenes de Blob, datos ficticios); producción espera la cuenta Pro de la empresa (D7): vea `docs/salida-produccion.md`.** Vea `docs/guia-referidos.md`. Vea `docs/guia-cms.md`, `docs/guia-portal.md` y `docs/inventario-textos.md`. Todavía usa una base y archivos locales en lugar de Neon (D4) y Vercel Blob. No se han creado cuentas ni contratado servicios.
- **Documento interno:** no subir al repositorio público de GitHub.

## 1. Resumen

| Tema | Propuesta |
| --- | --- |
| Aplicación | Seguir con el mismo proyecto de Next.js: sitio público, administrador y portales, separados por permisos |
| Base de datos | PostgreSQL en Neon, con Drizzle ORM y migraciones versionadas |
| Acceso | Usuario (correo) y contraseña con Better Auth; cuentas solo por invitación y verificación en dos pasos para el equipo interno |
| Archivos | Vercel Blob: un almacén público para el sitio y otro **privado** para los clientes |
| API REST | Solo donde hace falta: archivos, tareas programadas, monitoreo e integraciones |
| Orden | Base segura → CMS → portal de clientes → referidos → monitoreo |
| Publicación | Cada fase se prueba y aprueba en local. GitHub y Vercel solo se actualizan cuando usted lo pida |

**Para empezar a programar (fase 1) solo se necesita aprobar este plan.** Las demás decisiones tienen una fase límite en la sección 12.

## 2. Hallazgos que afectan el plan

1. **El plan actual de Vercel no es para empresas.** La cuenta usa Hobby, y los términos de Vercel solo lo permiten para uso personal o no comercial. Esto ya afecta al sitio publicado: hay que pasar a Pro o cambiar de proveedor.
2. **Falta un dominio para los correos.** Las invitaciones y los cambios de contraseña deben llegar a cualquier persona, pero hoy Resend solo envía al dueño de la cuenta. Opciones:
   - usar el dominio que Vercel Pro incluye gratis el primer año (por ejemplo, `.co`, si está disponible); o
   - agregar registros de Resend en un subdominio de `teamenergysuramerica.com`. **Esto requiere su autorización expresa**, porque usted pidió no tocar ese DNS.
3. **Neon gratis sirve para desarrollar, no para datos reales.** Solo guarda 6 horas de historial. El plan Launch permite hasta 7 días y, además, se necesitan copias externas.
4. **El avance del ejemplo no coincide.** Muestra 75 % con 3 de 6 etapas terminadas; si todas valen lo mismo, es 50 %. El avance se calculará con el peso de cada etapa, y los pesos deben sumar 100 %. Nadie escribirá el porcentaje total a mano.
5. **Las condiciones de referidos no están aprobadas.** La propuesta dice que el 2 % y el 4 % están "sujetos a aprobación definitiva". El programa no se podrá activar sin base de liquidación, condiciones de causación y fechas de pago.
6. **Los proyectos públicos son un riesgo para los referidos.** El portafolio incluye alcaldías e instituciones educativas. Pagar comisiones en contratos con entidades públicas puede tener consecuencias legales. **Quedarán excluidos por defecto** hasta tener el concepto escrito de un abogado.
7. **El repositorio es público.** Nunca debe contener datos de clientes, claves ni copias de la base de datos. Se recomienda hacerlo privado antes de la fase 1.
8. **Falta el número 6.** La lista pasa de la funcionalidad 5 a la 7. Hay que confirmar si falta un requisito.

## 3. Arquitectura

```text
              Sitio público        Administrador          Portal y referidos
              (cualquiera)         (equipo interno)       (clientes y referidores)
                    \                    |                    /
                     Next.js: páginas y Server Actions  +  API REST puntual
                                         |
                     Servicios: reglas del negocio, permisos y auditoría
                           |                 |                  |
                    Neon PostgreSQL     Vercel Blob           Resend
                    (datos)             público | privado     (correos)
```

- **Un solo proyecto** conserva el diseño y las funciones actuales, y evita mantener dos aplicaciones. Las rutas serán `/admin`, `/mi-team-energy` y `/referidos`.
- **Reglas en un solo lugar.** Las páginas, las Server Actions y la API usarán los mismos servicios. Cada servicio comprobará la sesión, el permiso y a quién pertenece el dato. Ocultar un botón no cuenta como seguridad.
- **Conexión a Neon:** `pg` con `attachDatabasePool`, como recomienda Neon para Vercel Fluid. Las migraciones usarán la conexión directa. La base y las funciones de Vercel estarán en la misma región.
- **Sitio público rápido:** las páginas se guardarán en caché y solo se renovará lo que cambie al publicar. Las páginas en caché podrán seguir visibles durante una falla corta de la base, pero no se garantiza para todas. Si falla al compilar una versión nueva, seguirá en línea la anterior. Nunca se mostrará contenido viejo de los archivos como si fuera actual.
- **Páginas privadas:** nunca irán en una caché compartida ni aparecerán en los buscadores.

### ¿Se necesita una API REST?

**Sí, pero no para todo.** Una API REST completa duplicaría trabajo y aumentaría lo que hay que proteger. Los formularios usarán Server Actions, como ahora. La API tendrá versión (`/api/v1`) y se usará para:

| Uso | Ejemplo |
| --- | --- |
| Autorizar la carga directa de archivos | `POST /api/v1/uploads` |
| Descargar archivos privados con permiso | `GET /api/v1/files/{id}` |
| Ejecutar tareas programadas | vencimientos, recordatorios y copias |
| Recibir datos de monitoreo | por proyecto, con credenciales propias |
| Integraciones futuras | contabilidad o aplicación móvil |

Las rutas de Better Auth irán aparte, en `/api/auth`. Como las reglas estarán en servicios, la API se podrá ampliar sin rehacer la plataforma.

## 4. Datos

La base se divide en grupos. Las cantidades de dinero se guardarán como pesos enteros y los porcentajes, como puntos básicos (2 % = 200), para evitar errores de redondeo.

| Grupo | Tablas principales |
| --- | --- |
| Acceso | usuarios, sesiones, cuentas, verificaciones, segundo factor, invitaciones, roles y permisos |
| Auditoría | eventos: quién, qué, cuándo, sobre qué registro y el cambio; sin contraseñas ni contenido de documentos |
| Contenido | entradas, revisiones, archivos del sitio y usos de cada archivo |
| Clientes | organizaciones, miembros de cada organización, proyectos y equipo asignado |
| Proyecto | etapas, eventos del cronograma, documentos y versiones, trámites, certificaciones, equipos, garantías, mantenimientos y fotos |
| Pagos | valores acordados, pagos, ajustes y soportes |
| Soporte | casos, mensajes y adjuntos |
| Referidos | referidores, versiones de las condiciones, aceptaciones, prospectos, historial, comisiones y movimientos |
| Monitoreo | conexiones, lecturas y errores |

### Reglas importantes

1. **El portafolio público y el proyecto privado son registros distintos.** Se pueden relacionar, pero publicar uno nunca mostrará los datos del otro.
2. **Los contenidos usan revisiones.** Cada vez que se guarda, se crea una revisión que no se puede cambiar. Publicar o restaurar es elegir una revisión. Así, la vista previa, el historial y la restauración funcionan igual en todos los contenidos.
3. **Cada tipo de contenido tendrá campos validados con `zod`.** Se conservarán las reglas actuales: autorización para publicar facturas, cierre de cursos, precios y fuentes. No se permitirá HTML libre, para proteger el diseño y la seguridad.
4. **Si dos personas editan lo mismo**, el segundo guardado avisará del cambio y no borrará el trabajo de la primera.
5. **Los pagos, las comisiones y la auditoría no se borran ni se cambian.** Los errores se corrigen con otro movimiento. El usuario de la base que usa la aplicación no tendrá permiso para modificarlos.
6. **Los datos de cada cliente quedan separados.** Cada consulta filtra por organización y proyecto, y las relaciones de la base impiden mezclar clientes. Habrá pruebas automáticas que intenten entrar a los datos de otro cliente.
7. **La base rechaza los duplicados**, incluso si dos solicitudes llegan al mismo tiempo.

## 5. Usuarios y permisos

Cada persona tendrá una sola cuenta, aunque sea cliente y referidor. Una persona del equipo puede tener varios roles; solo tendrá los permisos que necesite.

| Rol | Puede |
| --- | --- |
| Administrador | Gestionar usuarios y permisos, y ver la auditoría |
| Editor | Crear y editar borradores del sitio |
| Publicador | Revisar, publicar, ocultar y restaurar contenido |
| Gestor de proyectos | Actualizar solo los proyectos privados que tenga asignados |
| Comercial | Revisar prospectos y actualizar su avance |
| Finanzas | Registrar pagos y gestionar comisiones |
| Soporte | Atender los casos asignados |
| Cliente | Consultar sus proyectos y crear casos de soporte |
| Referidor | Registrar prospectos y consultar los suyos |

- **Separación de funciones:** en cada comisión, **tres personas distintas** la solicitan, la aprueban y registran su pago. Esto aplica también a los administradores. Tampoco puede participar quien se beneficie de esa comisión.
- **Administradores:** debe haber al menos dos. El sistema no permitirá desactivar al último.
- **Clientes:** una empresa puede tener varios usuarios y proyectos. La empresa decide quién puede ver pagos.

## 6. Seguridad y privacidad

### Acceso
- El registro público de Better Auth estará desactivado (`disableSignUp`). Las cuentas se crearán con una invitación personal, de un solo uso y con vencimiento. **Nunca se enviarán contraseñas por correo.**
- Las contraseñas tendrán mínimo 12 caracteres y se guardarán cifradas con un método de un solo sentido (*hash*). Habrá recuperación segura, y al cambiarlas se cerrarán las demás sesiones.
- El equipo interno usará verificación en dos pasos (TOTP) y códigos de recuperación. Para clientes y referidores será opcional al comienzo.
- Las cookies serán seguras y se podrán cerrar sesiones de forma remota. El límite de intentos se guardará en la base; el actual está en la memoria de cada servidor y no basta.
- No se podrá entrar haciéndose pasar por un cliente. Las acciones delicadas pedirán confirmar la identidad de nuevo.

### Archivos
- **Los archivos privados solo se entregarán después de comprobar el permiso.** El enlace interno de Blob nunca se mostrará.
- Se subirán directamente desde el navegador, porque las funciones de Vercel solo aceptan 4,5 MB. El servidor limitará el tipo, el tamaño y el destino. Cada archivo quedará **en cuarentena** hasta comprobar su contenido real.
- Las fotos perderán sus datos ocultos, como la ubicación. **Antes de aceptar archivos de clientes hay que elegir un servicio antivirus.** Hasta entonces, solo el equipo interno podrá subirlos.
- Los videos del sitio se publicarán preferiblemente en YouTube o Vimeo; el CMS guardará el enlace. También se podrán subir MP4 ya optimizados, con un límite de tamaño. Convertir videos automáticamente requiere otro servicio y queda fuera de la primera versión.

### Datos personales
- **Antes de usar datos reales** se necesitan una política de tratamiento, autorizaciones y tiempos de conservación, revisados por un abogado. La revisión debe cubrir a Neon, Vercel y Resend, y el almacenamiento fuera de Colombia.
- Se recogerá solo lo necesario. **La primera versión no guardará cuentas bancarias ni copias de documentos de identidad**; los pagos se harán por fuera del sistema.
- La persona que recomienda a alguien deberá tener su autorización. El equipo la confirmará antes de hacer gestión comercial.
- Habrá un proceso para atender solicitudes de consulta, corrección y eliminación, respetando los datos que la ley obligue a conservar.

### Ambientes y copias
- **Los datos reales solo estarán en producción.** El desarrollo y las versiones de prueba usarán datos ficticios y credenciales distintas. Las ramas normales de Neon copian los datos; si se necesita una rama a partir de producción, será **solo con la estructura** (*schema-only*).
- Producción usará Neon Launch con 7 días de historial y una copia externa diaria y cifrada. **La copia de la base no incluye los archivos**, así que Blob tendrá su propia copia.
- **Meta inicial, por aprobar:** perder como máximo 24 horas de datos ante un desastre y volver a operar en 8 horas. Se ensayará una restauración completa antes de usar datos reales y después cada trimestre.
- Habrá alertas de errores y accesos sospechosos, un plan de respuesta a incidentes y límites de gasto en los servicios.

## 7. CMS

### Qué se podrá administrar

| Contenido | Dónde estaba antes de la fase 3 |
| --- | --- |
| Proyectos, galerías y videos | `content/projects.ts`, `content/media.ts` |
| Servicios y públicos | `content/solutions.ts`, `content/home.ts` |
| Productos TESA | `content/catalogo/` |
| Nosotros, valores y equipo | `content/about.ts`; los perfiles son nuevos |
| Artículos, videos y cursos | `content/academia/`, `content/videos/`, `content/cursos/`, `content/academy.ts` |
| Comparaciones de facturas | `content/resultados/`, `content/results.ts` |
| Noticias y testimonios | Nuevos; no se inventará contenido |
| Parámetros de la calculadora | `content/calculator.ts` |
| Textos de páginas, entidades y contacto | `content/home.ts`, `content/entities.ts`, `content/catalog.ts`, `content/site.ts` |

Los textos que todavía estén escritos dentro de componentes se identificarán en la fase 2 y se pasarán al CMS. Los textos técnicos de la interfaz, como los mensajes de error, seguirán en el código.

### Cómo se publica

`Borrador → En revisión → Publicado → Oculto`

- **Vista previa:** muestra el borrador con el diseño real del sitio. Requiere una sesión del equipo con permiso y no aparece en buscadores.
- **Historial:** muestra quién cambió qué. Restaurar crea una revisión nueva, sin borrar las demás.
- **Ocultar:** saca el contenido del sitio sin eliminarlo. No se podrá eliminar un archivo que esté en uso.
- **Testimonios y facturas:** solo se publican si se registró la autorización, con fecha y soporte privado.
- **Calculadora:** cada cambio guarda su fuente, fecha, responsable y motivo. Antes de publicarlo se comparan los resultados con casos de ejemplo. **Las fórmulas siguen en el código**; desde el CMS solo cambian sus valores.
- **Dirección de las páginas:** si cambia, el sitio redirige la anterior a la nueva.

### Indicadores automáticos

- Se calcularán solo con proyectos **publicados**. Cada indicador tendrá una regla visible en el administrador.
- **kW y kWp no se sumarán.** Tampoco se mezclarán proyectos terminados y en desarrollo.
- Se propone empezar con el número de proyectos y la potencia terminada en kW y en kWp, por separado. La empresa debe aprobarlo.
- La potencia de hoy se pasará sin cambios. Antes hay que aclarar Maní, que aparece con 6.000 kW en su ficha y 6 MWp en el Inicio.

### Qué seguirá necesitando un programador

El equipo podrá actualizar el contenido sin ayuda técnica. Se necesitará un programador para crear diseños, módulos o campos nuevos, cambiar fórmulas, conectar otros sistemas y hacer el mantenimiento de seguridad.

## 8. Portal de clientes: Mi Team Energy

### Módulos

| Módulo | Información | Entrega |
| --- | --- | --- |
| Mi proyecto | Características técnicas, estado y avance | Fase 4 |
| Cronograma | Etapas y fechas previstas y reales | Fase 4 |
| Documentación | Planos, memorias y dossier, con versiones | Fase 4 |
| Legalización | Historial del trámite ante el operador de red | Fase 4 |
| Certificaciones | RETIE y demás documentos aplicables, con estado y vigencia | Fase 4 |
| Equipos | Marca, modelo, serial y ficha técnica | Fase 4 |
| Garantías | Vigencia, alcance, condiciones y soportes | Fase 4 |
| Registro fotográfico | Avances por fecha y etapa | Fase 4 |
| Mantenimiento | Historial y próximas visitas | Fase 5 |
| Pagos | Anticipos, pagos y saldo | Fase 5 |
| Soporte | Solicitudes, mensajes y estado | Fase 5 |
| Monitoreo | Producción y desempeño | Fase 7 |

La pantalla principal seguirá la imagen: nombre y estado del proyecto, avance, etapas y seis accesos (Documentos, Cronograma, Generación, Fotos, Garantías y Soporte). Los demás módulos estarán en el menú. Se usará el diseño actual de Team Energy, en lugar del verde y blanco de la imagen. **"Mi generación" no aparecerá hasta tener datos reales.**

### Reglas

- **Etapas iniciales:** ingeniería de detalle, suministro de materiales, instalación de módulos, instalación eléctrica, pruebas y puesta en marcha, y legalización y cierre documental.
- **Avance:** suma del peso de cada etapa × su porcentaje de avance. Cada proyecto conserva sus propios pesos aunque cambie la plantilla.
- **Visibilidad:** el equipo decide cuándo mostrar cada dato o documento al cliente. Lo nuevo empieza oculto.
- **Documentos:** al subir una versión nueva, la anterior se conserva. Se registra quién descarga cada archivo.
- **Pagos:** son informativos. Saldo = valor acordado + ajustes − pagos confirmados. **No habrá pagos en línea** en esta etapa. La empresa debe definir si la fuente oficial será el sistema o su contabilidad.
- **Garantías y certificaciones:** las fechas y condiciones salen de los documentos reales. El portal no declara que un proyecto cumple el RETIE; solo muestra los soportes que cargue la empresa.
- **Soporte:** cada caso tendrá un número, responsable, prioridad e historial. La empresa define los tiempos de respuesta. Las emergencias tendrán un canal telefónico, no el portal.
- **Monitoreo:** depende de la marca, el modelo y los permisos de cada inversor. Primero se probará un proyecto. Se mostrarán la fuente y la hora de la última lectura. **Si faltan datos, dirá "Sin datos", no 0.**

## 9. Referidos: Gane con Team Energy

El sitio trata al lector de "usted", así que se propone **"Recomiende energía. Genere ingresos."** y **"Gane con Team Energy"**. Si se prefieren "Recomienda" y "Gana", se puede hacer una excepción.

### Proceso

1. La persona solicita participar. El equipo revisa la solicitud y envía la invitación.
2. El referidor acepta una **versión específica** de las condiciones y recibe un código único, difícil de adivinar. El código solo identifica a quién recomienda; nunca sirve para iniciar sesión.
3. Registra al prospecto y declara que tiene su autorización.
4. El sistema busca duplicados y el equipo revisa el caso.
5. El referidor consulta el avance, sin ver datos privados del cliente ni de la negociación.
6. Cuando se cumplen las condiciones, Finanzas calcula y solicita la comisión. Otra persona la aprueba y una tercera registra el pago.

**Estados del prospecto:** `Recibido → En revisión → Aceptado → En gestión → Propuesta → Ganado o Perdido`. También puede quedar como `No aceptado`, `Vencido` o `Retirado`.

**Estados de la comisión:** `Pendiente → Causada → En aprobación → Aprobada → Programada → Pagada`. También puede quedar como `No procede` o `Anulada`. Las devoluciones y correcciones se registran con un ajuste.

### Comisiones

| Modalidad propuesta | Porcentaje | Cuándo aplica |
| --- | --- | --- |
| Referido comercial | 2 % | Team Energy hace la gestión comercial y el cierre |
| Negocio gestionado | 4 % | El referido llega con el negocio listo para formalizar |

- **Los porcentajes no se suman.** Team Energy elige la modalidad con criterios escritos y guarda el soporte; el referidor no la elige.
- Los porcentajes, la base, las fechas y los impuestos se administran por versiones. **Cada prospecto conserva la versión vigente cuando fue aceptado.** Un cambio nuevo no altera los casos anteriores.
- Comisión = base aprobada × porcentaje, redondeada con una sola regla. Los impuestos y las retenciones se muestran por separado y los confirma Contabilidad.
- El sistema no mostrará comisiones estimadas como si fueran ingresos seguros. El referidor verá el valor solo cuando la comisión esté aprobada.
- **El programa no se podrá publicar ni aceptar referidos** hasta aprobar las condiciones, la base, la causación, las fechas y los impuestos.

### Duplicados

- El sistema comparará el NIT o documento, el teléfono y el correo, después de unificar su formato. Los nombres parecidos y la misma ubicación solo generan una **revisión manual**.
- La base impedirá dos registros activos con la misma identificación principal. Los teléfonos y correos compartidos se revisarán, porque varias sedes o personas pueden usar los mismos.
- Si el prospecto ya existe, la persona solo verá "En revisión". **No se revelará si ya es cliente ni quién lo recomendó.**
- La empresa debe definir cuánto dura la protección de un referido y cómo resolver los desacuerdos. La fecha del registro servirá como prueba, pero no dará prioridad automática.
- También debe definir si pueden participar empleados, proveedores, familiares, clientes existentes o alguien que se recomiende a sí mismo.

## 10. Fases

El tamaño sirve para comparar el esfuerzo; no es una promesa de fecha. Cada fase termina con una demostración y su aprobación antes de comenzar la siguiente. Los cambios no pasan a GitHub ni a Vercel sin que usted lo pida.

### Fase 0. Preparación (pequeña)
- Aprobar el plan y confirmar si falta la funcionalidad 6.
- Revisar la versión 3 y, si usted lo autoriza, guardarla en un commit local. Así habrá un punto seguro para volver.
- Recomendado: hacer privado el repositorio de GitHub.

**Se aprueba cuando:** la versión 3 está revisada y guardada, y el alcance de la fase 1 está claro.

### Fase 1. Base segura (grande)
- Crear una base de **desarrollo** con datos ficticios: un proyecto gratuito de Neon (cuenta creada por usted) o PostgreSQL local con Docker, si está funcionando.
- Configurar Drizzle, las migraciones y usuarios de la base con permisos separados.
- Agregar invitaciones, ingreso, recuperación, verificación en dos pasos, sesiones, roles y auditoría.
- Crear la estructura de `/admin` con el diseño actual, y los servicios y la API básicos.
- Pasar el límite de envíos de los formularios a la base.

**Se aprueba cuando:** nadie puede registrarse por su cuenta, cada rol solo hace lo permitido, una cuenta bloqueada pierde el acceso y la base se puede crear desde cero con las migraciones. Los correos se prueban con un servicio simulado.

### Fase 2. CMS: archivos y proyectos (grande)
- Crear las revisiones, la vista previa, la publicación, el historial y la biblioteca de archivos del sitio.
- Pasar los 9 proyectos, sus galerías y videos al CMS.
- Activar los indicadores automáticos.
- Hacer el inventario final de los textos que pasarán al CMS.

**Se aprueba cuando:** una persona no técnica crea, revisa, publica, oculta y restaura un proyecto con fotos y video; el sitio y los indicadores se actualizan; y los 9 proyectos coinciden con los actuales.

### Fase 3. CMS completo (grande)
- Agregar servicios, productos, equipo, noticias, testimonios, artículos, videos, cursos, facturas, calculadora, textos, entidades y contacto.
- Pasar el contenido existente y comparar cada página antes y después.
- Entregar un manual y hacer una capacitación.

**Se aprueba cuando:** todo el contenido acordado se edita sin tocar código, se conservan las reglas de publicación y las páginas no pierden contenido, diseño, velocidad, accesibilidad ni SEO.

### Fase 4. Portal: proyecto y documentos (grande)
- Crear las organizaciones, los usuarios y la asignación de proyectos.
- Entregar los ocho módulos de la fase 4 (sección 8) y su administración.
- Agregar el almacén privado, la cuarentena de archivos y el registro de descargas.

**Se aprueba cuando:** un cliente solo ve sus datos autorizados. Las pruebas de acceso a otros clientes, con direcciones modificadas y enlaces directos a archivos, deben fallar.

**Estado:** aprobada el 1 de diciembre de 2026, solo en local.
- Empresas y accesos en `/admin/clientes`; trabajo del gestor y vista previa en `/admin/proyectos-clientes`; portal en `/mi-team-energy`.
- Pruebas: 40 automáticas del portal (accesos cruzados, direcciones cambiadas, enlaces directos, archivos ocultos o en cuarentena y permisos de la base), más una prueba en el navegador y en la versión compilada con dos empresas ficticias.
- Los archivos privados funcionan solo en este computador: falta el almacén privado (Vercel Blob). La revisión de PDF no es un antivirus (D11). Los pesos de las etapas siguen sin definir (D10).

### Fase 5. Portal: pagos, soporte y mantenimiento (mediana)
- Entregar los módulos, las notificaciones por correo y los permisos para ver pagos.
- Permitir adjuntos de clientes solo si ya funciona el antivirus.

**Se aprueba cuando:** los saldos coinciden con casos verificados por Finanzas, las correcciones conservan el historial y cada caso de soporte se puede seguir de principio a fin.

**Estado:** aprobada el 1 de diciembre de 2026, solo en local. Falta que Finanzas compare los saldos con casos verificados.
- Mantenimiento es un módulo más del gestor (próximas visitas e historial). Pagos en `/admin/pagos` (rol Finanzas) y soporte en `/admin/soporte` (rol Soporte). En el portal: `/pagos` y `/soporte` de cada proyecto.
- Los movimientos de pagos no se cambian ni se borran: se anulan con otro movimiento. El administrador registra qué personas de cada empresa ven los pagos, y Finanzas decide cuándo se muestran en cada proyecto.
- Avisos por correo de soporte, sin el texto de los mensajes. **Sin adjuntos de clientes**, porque falta el antivirus (D11).
- Pruebas: 16 automáticas nuevas (saldos, anulaciones, permisos por rol y por persona, notas internas, avisos y permisos de la base), más una prueba en el navegador y en la versión compilada con cuentas ficticias.
- **Falta para aprobarla:** que Finanzas compare los saldos con casos verificados por la empresa. Mientras D12 y D13 no se decidan, se usa la recomendación: la contabilidad es la fuente oficial y el portal no promete tiempos de respuesta.

### Fase 6. Referidos (grande)
- Crear la página del programa, las solicitudes, los códigos, los prospectos, los duplicados, el avance, las comisiones y los ajustes.
- Construirlo con condiciones ficticias y mantenerlo **desactivado en producción** hasta aprobar las condiciones reales.

**Se aprueba cuando:** dos registros simultáneos del mismo prospecto no crean duplicados, los cálculos coinciden con casos aprobados por Finanzas, cada comisión exige tres personas distintas y cada referidor ve solo sus datos.

**Estado:** aprobada el 1 de diciembre de 2026, solo en local y con condiciones ficticias. Falta que Finanzas compare los cálculos con casos aprobados.
- Página pública `/referidos` (con `noindex` y fuera del menú), área del referidor en `/referidos/panel`, revisión comercial en `/admin/referidos`, condiciones en `/admin/referidos/condiciones` y comisiones en `/admin/comisiones`.
- La base impide dos prospectos activos con la misma identificación (también si llegan al mismo tiempo) y que una misma persona solicite, apruebe y pague una comisión, o que sea el referidor.
- Pruebas: 13 automáticas nuevas y una prueba en el navegador con cuentas ficticias de cada rol. En la versión compilada, las condiciones ficticias dejan el programa cerrado.
- **Falta para aprobarla:** que Finanzas compare los cálculos con casos aprobados por la empresa. **Falta para abrir el programa:** D14 completo.

### Fase 7. Monitoreo (por definir)
- Confirmar las marcas, los modelos, los permisos, los costos y los límites de las API.
- Probar un proyecto piloto y, según el resultado, agregar los demás. Si no hay API, evaluar la carga de archivos CSV.

**Se aprueba cuando:** los datos del piloto coinciden con la plataforma del fabricante, las lecturas no se duplican y las fallas se muestran con claridad.

**Estado:** base sin marca aprobada el 1 de diciembre de 2026, solo en local. El usuario eligió construirla antes del inventario. La fase se cierra con el piloto.
- El gestor crea fuentes y carga archivos CSV con la energía de cada día (`/admin/proyectos-clientes/[id]/generacion`, con plantilla). El cliente ve «Mi generación» cuando una fuente está visible.
- Una lectura por fuente y día: cargar el mismo archivo otra vez, o al mismo tiempo, no duplica nada. Un valor distinto no se cambia sin pedir «Reemplazar». Se rechazan días futuros, valores imposibles para la potencia del proyecto y filas dudosas, con su motivo.
- Un día sin lectura se muestra como «Sin datos», nunca como 0. Se ve la fecha de la última lectura y cuándo se cargó, y un aviso si los datos tienen más de tres días.
- Pruebas: 7 automáticas nuevas y una prueba en el navegador y en la versión compilada con datos ficticios.
- **Falta (D15):** inventario de marcas, modelos y permisos por proyecto; elegir el piloto; conectar la API de ese fabricante y comprobar que los datos coinciden con su plataforma.

### Fase 8. Salida a producción (mediana)
Los pasos que correspondan se repiten **cada vez que se publique una fase**; no hay que esperar a terminar todo el proyecto.
- Contratar los servicios aprobados y crear producción con claves propias.
- Configurar el dominio, los correos, las alertas, los límites de gasto y las copias.
- Revisar la seguridad. Antes de usar datos reales del portal o de referidos, se recomienda una prueba independiente.
- Ensayar el paso del contenido y una restauración completa de la base y los archivos.
- Capacitar al equipo, empezar con pocos usuarios y tener un plan para volver a la versión anterior. Las migraciones deben permitirlo sin perder datos.

**Se aprueba cuando:** pasan las pruebas, la restauración cumple la meta y las personas responsables de Operaciones, Finanzas y Legal aprueban lo que les corresponde.

**Preparación (1 de diciembre de 2026, solo en local, sin crear cuentas):**
- Almacén privado en Vercel Blob con subida directa a una cuarentena: se activa con `PRIVATE_BLOB_READ_WRITE_TOKEN`. Probado con un sustituto en memoria, no con el servicio real.
- Limpieza diaria de datos vencidos (`vercel.json`, `/api/cron/limpieza`, `npm run db:limpiar`).
- Copia cifrada (`npm run db:copia`) y restauración en una base vacía (`npm run db:restaurar`), ensayadas en las pruebas.
- Alertas de npm: corregidas la crítica y las altas; quedan 4 moderadas de `drizzle-kit`, que no viaja al sitio.
- Guía de pasos, variables, copias y vuelta atrás: `docs/salida-produccion.md`.

**Completado el 2 de diciembre de 2026 (probado en el entorno de pruebas en la nube, datos ficticios):**
- Fotos y videos del CMS en Vercel Blob público (`PUBLIC_BLOB_READ_WRITE_TOKEN`), con subida directa de los videos.
- Copia y restauración de los archivos de los dos almacenes (`npm run archivos:copia` y `archivos:restaurar`).
- Alertas de errores inesperados, ingresos fallidos, accesos negados repetidos y fallas de la limpieza diaria, en la auditoría y por correo a los administradores.

### Cómo pasar el contenido actual

1. Guardar un inventario y una copia de los archivos y textos actuales.
2. Importarlos con un proceso que se pueda repetir sin crear duplicados.
3. Comparar cantidades, textos, potencias, imágenes, direcciones y SEO.
4. Probar los dos sistemas en local, sin editar ambos a la vez.
5. Pausar los cambios, hacer la importación final y dejar la **base de datos como única fuente oficial**.
6. Conservar los archivos anteriores en el historial interno. Los ejemplos ficticios nunca se importan.

Esto reemplaza la decisión anterior de usar archivos de texto. Hasta terminar el cambio de cada sección, su contenido se sigue editando en los archivos.

## 11. Pruebas en cada fase

| Prueba | Qué comprueba |
| --- | --- |
| Reglas | Avance, indicadores, saldos, comisiones, redondeos y fechas en hora de Colombia |
| Base de datos | Migraciones, restricciones, operaciones simultáneas y recuperación ante errores |
| Permisos | Cada rol, acción, API y archivo, incluidos los intentos de ver datos ajenos |
| Recorridos completos | Invitación, ingreso, publicación, portal, soporte y comisión |
| Sitio actual | Formularios, calculadora, catálogo, Academia, facturas, SEO y menús |
| Calidad | Celular y computador, teclado, accesibilidad, velocidad, `npm run lint` y `npm run build` |
| Seguridad | Sesiones, límite de intentos, archivos maliciosos, claves y dependencias |

Se usarán datos ficticios y servicios de correo simulados. Las pruebas reales en producción se harán solo con autorización.

## 12. Decisiones pendientes

| N.º | Decisión | Recomendación | Antes de |
| --- | --- | --- | --- |
| D1 | Aprobar el plan y el orden | **Aprobado** el 1 de diciembre de 2026 | Fase 1 |
| D2 | ¿Falta la funcionalidad 6? | Confirmar; no frena la base segura | Fase 2 |
| D3 | Hacer privado el repositorio | Sí, antes de empezar | Fase 1 |
| D4 | Base de desarrollo | Neon gratis con datos ficticios. **Hecho el 2 de diciembre de 2026** (`team-energy-pruebas`, en la cuenta personal); la base local sigue para el trabajo diario | Probar Neon antes de la fase 2 |
| D5 | Indicadores y potencia de Maní | Separar kW y kWp, y verificar la ficha técnica | Fase 2 |
| D6 | Personas y permisos del equipo | Mínimo dos administradores; para comisiones, tres personas | Fase 2; comisiones, fase 6 |
| D7 | Vercel comercial | Pro, a nombre de la empresa; el sitio actual ya lo necesita | Lo antes posible |
| D8 | Dominio para los correos | Dominio incluido en Pro o subdominio autorizado | Primer uso real de cuentas |
| D9 | Datos personales y conservación | Revisión de un abogado | Primer uso con datos reales |
| D10 | Peso de las etapas | Definir una plantilla que sume 100 % | Fase 4 |
| D11 | Antivirus para archivos | Comparar servicios, costos y privacidad | Archivos de clientes |
| D12 | Fuente oficial de los pagos | Contabilidad como fuente oficial; el portal muestra los datos verificados. **Aplicada de forma provisional en la fase 5** | Fase 5 |
| D13 | Tiempos de soporte y canal de emergencias | Definir responsables y horarios. **Mientras tanto, el portal no promete tiempos y remite las emergencias a la línea 123** | Fase 5 |
| D14 | Condiciones de referidos | Ver la lista siguiente. **El programa funciona con una versión ficticia y está cerrado en producción** | Activar referidos |
| D15 | Inversores y permisos de monitoreo | Hacer un inventario por proyecto | Fase 7 |
| D16 | Meta de recuperación y copia externa | Máximo 24 horas de datos y 8 horas para volver a operar | Primer uso con datos reales |

### D14: condiciones de referidos

Gerencia, Finanzas, Contabilidad y un abogado deben definir:

1. **Base:** ¿valor del contrato, utilidad o valor recaudado? ¿Antes o después de IVA, descuentos, obras de terceros, transporte y cambios? Para proteger la rentabilidad, **se sugiere comparar varios proyectos reales antes de elegir**.
2. **Causación:** ¿con la firma, el anticipo, cada pago recibido o la entrega?
3. **Pago:** plazo, documentos, impuestos, retenciones y valor mínimo o máximo.
4. **Cambios:** cancelaciones, devoluciones, reducciones del contrato y clientes que no pagan.
5. **Modalidad de 2 % o 4 %:** criterios que se puedan comprobar y quién decide.
6. **Participación y vigencia:** quién puede participar, cuánto dura la protección y cómo se resuelven los duplicados.
7. **Exclusiones:** entidades públicas, conflictos de interés y pagos indebidos.
8. **Relación legal:** contrato, situación tributaria y laboral del referidor, publicidad y datos personales.

## 13. Costos de los servicios

Precios en dólares, consultados el 1 de diciembre de 2026. No incluyen impuestos ni desarrollo. **Hay que verificarlos antes de contratar.**

| Servicio | Desarrollo | Producción |
| --- | --- | --- |
| Vercel | Local, sin costo | Pro: desde USD 20 al mes por cada usuario de desarrollo. Incluye USD 20 de crédito de uso al mes; si se supera, se cobra aparte |
| Neon | Gratis: 100 horas de cómputo (CU) y 1 GB por proyecto | Launch: pago por uso, sin mínimo mensual. USD 0,106 por hora de CU, USD 0,35 por GB al mes y USD 0,20 por GB de historial al mes |
| Vercel Blob | Archivos locales o un almacén de prueba | Cerca de USD 0,023 por GB al mes, más operaciones y transferencia |
| Resend | Correo simulado | Plan gratis: 3.000 correos al mes y máximo 100 al día |
| Dominio | No se necesita | Primer año incluido con Pro en algunas terminaciones; después se paga la renovación |
| Antivirus, copias externas, monitoreo y prueba de seguridad | No se contratan | Por cotizar |

**Ejemplo de Neon (no es una cotización):** con 0,25 CU durante 240 horas al mes, el cómputo costaría cerca de USD 6,36 (0,25 × 240 × 0,106). Si estuviera activo todo el mes (730 horas), costaría cerca de USD 19,35. El almacenamiento, el historial, las copias y la transferencia se cobran aparte.

Las cuentas deben estar a nombre de la empresa, con verificación en dos pasos y alertas de gasto. La empresa acepta los términos y registra los medios de pago.

**Fuentes:** [términos de Vercel](https://vercel.com/legal/terms), [Vercel Pro](https://vercel.com/docs/plans/pro-plan), [precios de Vercel](https://vercel.com/pricing), [límites de las funciones](https://vercel.com/docs/functions/limitations), [Blob privado](https://vercel.com/docs/vercel-blob/private-storage), [guía y precios de Blob](https://vercel.com/kb/guide/vercel-blob), [planes de Neon](https://neon.com/docs/introduction/plans), [Neon con Vercel](https://neon.com/docs/guides/vercel-connection-methods), [ramas solo con estructura](https://neon.com/docs/guides/branching-schema-only), [opciones de Better Auth](https://better-auth.com/docs/reference/options), [verificación en dos pasos](https://better-auth.com/docs/plugins/2fa), [precios de Resend](https://resend.com/pricing) y [dominios en Resend](https://resend.com/docs/add-a-domain).

## 14. Riesgos principales

| Riesgo | Cómo se reduce |
| --- | --- |
| Un cliente ve los datos de otro | Permisos en cada servicio, relaciones en la base, pruebas automáticas y prueba independiente |
| Las comisiones afectan la rentabilidad | Programa bloqueado sin condiciones, simulación con proyectos reales y aprobación separada |
| Se pierden datos o archivos | Historial, copias externas de la base y de los archivos, y restauraciones de prueba |
| Alguien roba una cuenta interna | Verificación en dos pasos, límites de intentos, alertas y cierre remoto de sesiones |
| El cambio al CMS daña el sitio actual | Cambio por secciones, comparación de páginas y regreso a la versión anterior |
| El proyecto crece demasiado | Fases cortas, criterios de aprobación y cambios acordados antes de programarlos |
| Los archivos traen virus | Cuarentena, revisión del contenido real y antivirus obligatorio para clientes |
| El monitoreo no está disponible | Piloto por marca, opción de CSV y módulo independiente |
| Nadie actualiza la información | Responsable por módulo, fecha de revisión y recordatorios |

## 15. Fuera de la primera versión

Pagos en línea, firma electrónica, facturación, cuentas bancarias de referidores, conversión automática de videos, diseño libre de páginas, aplicación móvil y conexión automática con contabilidad. Se pueden planear después.

## 16. Verificación de los requisitos

| Código | Requisito | Dónde está | Fase |
| --- | --- | --- | --- |
| C1 | Crear, editar y publicar proyectos | Sección 7 | 2 |
| C2 | Fotos, videos y características técnicas | Secciones 6 y 7 | 2 |
| C3 | Indicadores automáticos | Sección 7 | 2 |
| C4 | Servicios, productos y equipo | Sección 7 | 3 |
| C5 | Noticias, contenido educativo y testimonios | Sección 7 | 3 |
| C6 | Parámetros de la calculadora | Sección 7 | 3 |
| C7 | Textos, imágenes y contacto | Sección 7 | 3 |
| C8 | Vista previa antes de publicar | Sección 7 | 2 y 3 |
| C9 | Usuarios, permisos e historial | Secciones 4, 5 y 7 | 1, 2 y 3 |
| C10 | Conservar el diseño y las funciones actuales | Secciones 3, 10 y 11 | Todas |
| C11 | Seguridad, facilidad de uso y escalabilidad | Secciones 3, 6, 10 y 11 | Todas |
| C12 | Actualizar sin programador | Sección 7, con sus límites | 2 y 3 |
| P1 | Usuario y contraseña para cada cliente | Secciones 5 y 6 | 1 y 4 |
| P2 | Estado, avance y etapas | Sección 8 | 4 |
| P3 | Los 12 módulos del portal | Sección 8 | 4, 5 y 7 |
| P4 | Los seis accesos de la imagen | Sección 8 | 4, 5 y 7 |
| R1 | Modalidades de 2 % y 4 % | Sección 9 | 6 |
| R2 | Registrar al cliente y consultar el avance | Sección 9 | 6 |
| R3 | Consultar la comisión aprobada y recibir el pago | Sección 9; el pago se hace por fuera del sistema | 6 |
| R4 | Código único por referidor | Sección 9 | 6 |
| R5 | Trazabilidad y estado de las comisiones | Secciones 4 y 9 | 6 |
| R6 | Evitar duplicados | Secciones 4 y 9 | 6 |
| R7 | Definir base, causación y fechas antes de publicar | Secciones 9 y 12 (D14) | Antes de activar |
| T1 | PostgreSQL con Neon y API REST si hace falta | Secciones 3 y 4 | 1 |
| T2 | Planear primero y ejecutar por fases | Sección 10 | Todas |

## 17. Primer paso después de aprobar

1. Revisar la versión 3 y guardarla en un commit **local**, si usted lo autoriza.
2. Elegir la base de desarrollo (D4). Si es Neon, usted crea la cuenta y acepta los términos. La clave se guarda en `.env.local`; **no se envía por el chat ni se sube a GitHub**.
3. Empezar la fase 1 con las tablas de acceso, las invitaciones y las pruebas de permisos, solo con datos ficticios.
4. Mostrar el resultado y pedir su aprobación antes de la fase 2.
