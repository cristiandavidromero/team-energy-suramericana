# Cómo agregar una comparación de facturas

> **Con el CMS activo, cambiar estos archivos no cambia el sitio:** use el panel. Esta guía solo sirve cuando el sitio usa los archivos.

Cada caso es un archivo `.md` de esta carpeta. Los archivos que empiezan con `_` no son casos reales.

Mientras no haya casos publicados, la sección **no aparece en internet**. En su computador se muestra un ejemplo con datos ficticios (`_00-ejemplo.md`), que desaparece al publicar el primer caso real.

## Antes de empezar: proteja los datos del cliente

1. **Pida autorización escrita.** Debe decir qué se puede publicar: nombre, cifras, fechas e imágenes de las facturas.
2. **No guarde facturas originales en la carpeta del proyecto**, ni siquiera por un momento. Guárdelas en otro lugar seguro.
3. **No agregue un caso a esta carpeta sin autorización.** `publicado: false` lo oculta en el sitio, **pero no en GitHub**: si el repositorio es público, cualquiera puede ver los borradores que se suban.

## Agregar un caso

1. Reúna las facturas de antes y después. Lo ideal son 12 pares de meses seguidos. Incluya todos los meses del período elegido, no solo los mejores.
2. Copie `_plantilla.md` y póngale un nombre como `01-hotel-ejemplo.md`, en minúsculas y sin tildes, eñes ni espacios. El número define el orden.
3. Complete los datos. Para agregar otro par, copie desde `- antes:` hasta el último `valor:` y péguelo debajo, con los mismos espacios al inicio de cada línea.
4. Pida a otra persona que compare cada cifra con la factura original.
5. Con la autorización, cambie `autorizacion_cliente` y `publicado` a `true`.
6. Guarde el archivo y publique el sitio.

Los promedios, los porcentajes y las gráficas se calculan solos. El caso aparece en la página de resultados y los enlaces del Inicio y de Proyectos se activan. El Inicio muestra el primer caso. Si indica un `proyecto`, también aparece en su ficha.

## Datos del caso

| Dato | Qué escribir |
| --- | --- |
| `titulo` | Nombre autorizado. Si el cliente no quiere aparecer, use algo general, como "Hotel en Casanare" |
| `proyecto` | Opcional. Enlaza la ficha del proyecto. **No lo use si el cliente pidió no ser identificado** |
| `inicio_operacion` | Día en que el sistema empezó a operar |
| `desde` y `hasta` | Primer y último día del período de la factura, por ejemplo `"2025-06-01"` |
| `kwh` | Energía tomada de la red (importada), sin puntos de miles. Para decimales, use punto: `1250.5` |
| `valor` | Valor del servicio de energía en pesos, sin signo ni puntos: `1250000` |
| `soportes` | Opcional. Imágenes de facturas con los datos personales ocultos |

`proyecto` es el final de la dirección de su ficha (`/proyectos/…`). El enlace solo aparece si el proyecto está publicado. **Si cambia la dirección en el CMS, cámbiela también en este archivo.** Opciones actuales: `gd-bess-mani`, `eco-sun`, `gd1-tauramena`, `colegio-politecnico`, `hotel-villamizar`, `hotel-herblan`, `alcaldia-la-esperanza`, `impresion-digital` y `rio-de-piedras`. Los generadores que venden su energía a la red, como GD1 Tauramena, no se pueden medir con esta comparación.

### Qué incluir en `valor`

Use el mismo criterio en todas las facturas: el valor del servicio de energía del período, con los créditos y cobros por excedentes.

**No incluya** aseo, alumbrado público, intereses de mora, financiaciones, reconexiones, ajustes de otros períodos ni saldos anteriores. Si quedó un saldo a favor, escriba `0` y explíquelo en el texto del caso.

### Reglas que revisa el sitio

Al publicar un caso, el sitio revisa que:

- el período de **antes** termine antes de `inicio_operacion`, y el de **después** empiece ese día o más tarde;
- los dos períodos sean de la misma época, en años distintos;
- la duración de los dos períodos no difiera en más de 7 días;
- no haya facturas repetidas ni fechas que se crucen;
- la autorización del cliente esté marcada.

El sitio no puede comprobar que las cifras coincidan con las facturas ni que exista la autorización. Eso lo debe revisar la empresa.

## Imágenes de facturas (opcional)

Las imágenes deben estar en `public/media/resultados/`, en WebP, JPG o PNG. **No use PDF**, porque el texto tapado a veces se puede recuperar.

Oculte estos datos antes de copiar la imagen a esa carpeta:

- nombre, documento o NIT, dirección, teléfono y correo;
- número de cuenta, cliente, contrato, medidor y factura;
- códigos de barras, códigos QR y referencias de pago.

Cubra los datos con rectángulos de un color sólido, no con desenfoque. Después, **exporte una imagen nueva**, ábrala y confirme que no se pueda leer ningún dato. Quite también los metadatos, como la ubicación. Use nombres de archivo que no identifiquen al cliente.

En el archivo del caso, reemplace `soportes: []` por esto:

```yaml
soportes:
  - archivo: "/media/resultados/caso-01-antes.webp"
    descripcion: "Factura de junio de 2025, con los datos personales ocultos"
```

## Retirar un caso

Cambie `publicado` a `false` para ocultar el caso y publique el sitio. Si el cliente retira su autorización, borre también el archivo del caso y sus imágenes. Si ya los subió a GitHub, seguirán en el historial: pida ayuda técnica para quitarlos de allí.
