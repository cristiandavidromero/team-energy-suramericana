# Guía del programa Gane con Team Energy

Manual del equipo para el programa de referidos. **Está construido con condiciones ficticias y apagado en el sitio publicado.** No se puede abrir hasta que Gerencia, Finanzas, Contabilidad y un abogado aprueben las condiciones reales (D14 del plan).

## Quién hace qué

| Rol | Qué hace | Dónde |
| --- | --- | --- |
| Administrador | Crea, publica y retira las versiones de las condiciones. | `/admin/referidos/condiciones` |
| Comercial | Aprueba o rechaza las solicitudes, revisa los duplicados y avanza cada recomendación. | `/admin/referidos` |
| Finanzas | Abre, calcula, aprueba y paga las comisiones. **Tres personas distintas.** | `/admin/comisiones` |
| Referidor | Acepta las condiciones, recomienda y consulta el avance. | `/referidos/panel` |

Las personas del equipo no pueden ser referidoras mientras la empresa no lo defina.

## 1. Condiciones (administrador)

- Cada versión queda fija: para corregirla, cree otra. Al publicar una, la anterior se retira.
- Los referidores deben aceptar cada versión nueva antes de seguir recomendando.
- Un prospecto conserva la versión vigente **cuando el equipo lo aceptó**. Una versión nueva no cambia los casos anteriores.
- **Ficticia:** una versión marcada así solo funciona en este computador. En el sitio publicado, el programa solo abre con una versión real y la variable `REFERRALS_ENABLED=1`.
- Si retira la versión vigente, el programa se cierra: no se reciben solicitudes ni recomendaciones.

## 2. Solicitudes (Comercial)

1. Una persona llena el formulario de `/referidos`. Comercial recibe un aviso por correo, sin los datos.
2. Confirme su identidad y pulse **Aprobar e invitar**. La persona recibe una invitación para crear su cuenta; si ya tenía una, recibe el acceso.

## 3. Recomendaciones (Comercial)

- **Identificación:** el referidor escribe el NIT o el documento. El sistema quita puntos, guiones y espacios.
- **Duplicados:** si otro prospecto activo tiene la misma identificación, el nuevo queda «En revisión» y marcado como posible duplicado. El referidor no sabe quién lo recomendó ni si ya es cliente. En la ficha aparecen también los que comparten teléfono o correo, o una identificación casi igual (por ejemplo, con y sin dígito de verificación): revíselos a mano.
- **Estados:** Recibido → En revisión → Aceptado → En gestión → Propuesta → Ganado. También: No aceptado, Perdido, Vencido o Retirado (el referidor puede retirarlo antes de que se acepte).
- **Al aceptarlo**, elija la modalidad (2 % o 4 % en la versión ficticia) y escriba el criterio que se pueda comprobar. Desde ese momento, la modalidad y la versión quedan fijas.
- Las notas son internas. El referidor recibe un correo cuando cambia el estado, sin detalles.
- **Entidades públicas:** el formulario las excluye, hasta tener el concepto de un abogado.

## 4. Comisiones (Finanzas)

1. **Abrir:** cuando un prospecto se gana, aparece en «Prospectos ganados sin comisión».
2. **Causar:** cuando se cumple la condición de causación, escriba cuál fue.
3. **Solicitar:** escriba la base aprobada. La comisión se calcula sola: base × porcentaje, redondeada al peso más cercano.
4. **Aprobar:** otra persona.
5. **Programar** el pago (opcional) y **registrar el pago:** una tercera persona, con la fecha y el comprobante.

- Ninguna de las tres puede ser el referidor. La base de datos también lo exige.
- Antes de la aprobación se puede marcar que **no procede**; después, se **anula**.
- Las devoluciones y correcciones después del pago se registran como **ajustes**.
- El referidor ve el valor solo desde que la comisión está aprobada. Los impuestos y las retenciones los confirma Contabilidad.

## Pendiente antes de abrir el programa (D14)

- **Base:** valor del contrato, utilidad o valor recaudado, y si es antes o después de IVA y descuentos.
- **Causación:** con la firma, el anticipo, cada pago o la entrega.
- **Pago:** plazo, documentos, impuestos, retenciones y valores mínimo y máximo.
- **Cambios:** cancelaciones, devoluciones y clientes que no pagan.
- **Modalidad:** criterios comprobables para elegir el 2 % o el 4 %, y quién decide.
- **Participación:** quién puede participar, cuánto dura la protección y cómo se resuelven los desacuerdos.
- **Exclusiones:** entidades públicas, conflictos de interés y pagos indebidos.
- **Relación legal:** contrato, situación tributaria y laboral, publicidad y datos personales.
- **Comprobación:** que Finanzas compare los cálculos con casos aprobados por la empresa.
- **Lanzamiento:** quitar el `noindex` de `/referidos` y agregar el enlace en el menú.
