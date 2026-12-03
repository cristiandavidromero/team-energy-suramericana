import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { constructionTemplate, stagesFromTemplate } from "@/lib/portal/construction-template";
import { daysBetween, evenWeights, stageStatus } from "@/lib/portal/schedule";

import { contentDefinitions, fieldTypes, isFieldType, typeIssues, type ContentData } from "@/lib/cms/definitions";
import {
  assetRefs,
  draftSchema,
  emptyValues,
  findIssues,
  fromFormValues,
  parseDecimal,
  toFormValues,
  toPublic,
  type AnyValues,
  type AssetSource,
} from "@/lib/cms/fields";
import { defineFields, group, line, list, markdown, number, photo, texts } from "@/lib/cms/field-helpers";
import { markdownIssues, markdownPhotoIds, resolveMarkdown } from "@/lib/cms/markdown";
import { contentTypes } from "@/lib/cms/type-names";

const PHOTO = "00000000-0000-4000-8000-000000000001";
const OTHER = "00000000-0000-4000-8000-000000000002";

const fields = defineFields({
  nombre: line("Nombre", 10),
  opcional: line("Opcional", 10, { optional: true }),
  precio: number("Precio", 0, 5000, { optional: true }),
  dato: group("Dato", { valor: line("Valor"), unidad: line("Unidad") }, { optional: true }),
  puntos: texts("Puntos", "Punto", { minItems: 1, maxItems: 2 }),
  fotos: list("Fotos", "Foto", { foto: photo("Foto"), peso: number("Peso", 1, 9) }),
  texto: markdown("Texto", { optional: true }),
});

describe("campos", () => {
  it("todos los tipos tienen definición y sus datos vacíos son un borrador válido", () => {
    for (const type of contentTypes) {
      expect(contentDefinitions[type].name, type).toBeTruthy();
      if (!isFieldType(type)) continue;
      const empty = emptyValues(fieldTypes[type].fields);
      expect(contentDefinitions[type].draft.safeParse(empty).success, type).toBe(true);
      // Ninguno se puede publicar vacío.
      expect(typeIssues(type, empty as never).length, type).toBeGreaterThan(0);
      expect(contentDefinitions[type].publish.safeParse(empty).success, type).toBe(false);
    }
  });

  it("el borrador limita la estructura y los tamaños", () => {
    const schema = draftSchema(fields);
    const empty = emptyValues(fields);
    expect(schema.safeParse(empty).success).toBe(true);
    for (const bad of [
      { ...empty, extra: 1 },
      { ...empty, nombre: "x".repeat(11) },
      { ...empty, precio: 5001 },
      { ...empty, puntos: ["a", "b", "c"] },
      { ...empty, fotos: [{ foto: { assetId: "../x", alt: "" }, peso: null }] },
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it("indica qué falta y dónde", () => {
    const data: AnyValues = {
      ...emptyValues(fields),
      dato: { valor: "3", unidad: "" },
      puntos: ["uno", ""],
      fotos: [{ foto: { assetId: PHOTO, alt: "" }, peso: null }],
    };
    expect(findIssues(fields, data).map((issue) => issue.path.join("."))).toEqual([
      "nombre",
      "dato.unidad",
      "puntos.1",
      "fotos.0.foto",
      "fotos.0.peso",
    ]);
    // Cada mensaje dice en qué elemento está el problema.
    expect(findIssues(fields, data).map((issue) => issue.message)).toEqual(
      expect.arrayContaining(["Dato, Unidad: escriba el texto", "Foto 1, Peso: escriba un número"]),
    );
    // Un grupo opcional puede quedar vacío, y 0 cuenta como un número escrito.
    const complete = { ...emptyValues(fields), nombre: "Hola", puntos: ["uno"], precio: 0 };
    expect(findIssues(fields, complete)).toEqual([]);
  });

  it("encuentra todos los archivos, también los del texto", () => {
    const data: AnyValues = {
      ...emptyValues(fields),
      fotos: [{ foto: { assetId: PHOTO, alt: "" }, peso: null }],
      texto: `![Otra](foto:${OTHER}) ![Repetida](foto:${PHOTO})`,
    };
    expect(assetRefs(fields, data)).toEqual({ imagen: [PHOTO, OTHER], video: [] });
  });

  it("los números se escriben como en Colombia y no cambian al abrirlos y guardarlos", () => {
    expect(parseDecimal("3.500.000")).toBe(3_500_000);
    expect(parseDecimal("0,126")).toBe(0.126);
    expect(parseDecimal("0")).toBe(0);
    expect(parseDecimal(" ")).toBeNull();
    for (const text of ["4.5", "1,2,3", "abc", "1e3"]) expect(parseDecimal(text), text).toBeUndefined();

    const data: AnyValues = { ...emptyValues(fields), precio: 0.126, fotos: [{ foto: null, peso: 4.5 }] };
    expect(fromFormValues(fields, toFormValues(fields, data))).toEqual({ data, issues: [] });
    const wrong = fromFormValues(fields, { ...toFormValues(fields, data), fotos: [{ foto: null, peso: "4.5" }] });
    expect(wrong.issues.map((issue) => issue.path)).toEqual([["fotos", 0, "peso"]]);
  });
});

describe("datos para el sitio", () => {
  const size = { width: 10, height: 10, blurDataURL: "" };
  const assets: AssetSource = {
    photo: (id) => (id === PHOTO ? { src: "/medios/a.webp", ...size } : undefined),
    clip: () => undefined,
  };

  it("nunca incluyen los datos privados, también dentro de las listas", () => {
    const secret = "DATO-PRIVADO";
    const authorized = { fecha: "2026-01-01", soporte: secret };
    const person = { nombre: "Nombre ficticio", cargo: "", descripcion: "", foto: null, autorizacion: "2026-01-02" };
    const results = [
      toPublic(fieldTypes.testimonio.fields, { ...emptyValues(fieldTypes.testimonio.fields), autorizacion: authorized }, assets),
      toPublic(fieldTypes.resultado.fields, { ...emptyValues(fieldTypes.resultado.fields), autorizacion: authorized }, assets),
      toPublic(fieldTypes.pagina_nosotros.fields, { ...emptyValues(fieldTypes.pagina_nosotros.fields), equipo: [person] }, assets),
      toPublic(
        fieldTypes.calculadora.fields,
        { ...emptyValues(fieldTypes.calculadora.fields), fuente: secret, fecha_fuente: "2026-01-01", motivo: secret },
        assets,
      ),
    ];
    const text = JSON.stringify(results);
    expect(text).toContain("Nombre ficticio");
    for (const hidden of [secret, "2026-01-01", "2026-01-02"]) expect(text).not.toContain(hidden);
  });

  it("incluyen las direcciones de los archivos y fallan si falta una foto", () => {
    const data = { ...emptyValues(fields), texto: `![Una](foto:${PHOTO})`, fotos: [{ foto: { assetId: PHOTO, alt: "Una" }, peso: 1 }] };
    const result = toPublic(fields, data, assets);
    expect(result.fotos[0].foto).toEqual({ src: "/medios/a.webp", alt: "Una", ...size });
    expect(result.texto).toBe("![Una](foto:/medios/a.webp)");
    const missing = { ...data, fotos: [{ foto: { assetId: OTHER, alt: "" }, peso: 1 }] };
    expect(() => toPublic(fields, missing, assets)).toThrow(OTHER);
  });
});

describe("texto con formato", () => {
  it("acepta los artículos actuales", () => {
    for (const name of ["01-como-funciona-la-energia-solar", "02-excedentes-y-factura-de-energia", "03-que-sistema-solar-necesito"]) {
      const body = readFileSync(`content/academia/${name}.md`, "utf8").replace(/\r\n/g, "\n").split("\n---\n")[1];
      expect(body.length, name).toBeGreaterThan(1000);
      expect(markdownIssues(body), name).toEqual([]);
    }
  });

  it("rechaza lo que el sitio no puede mostrar", () => {
    for (const body of [
      "![](diagrama:sistema)",
      "![Uno](diagrama:otro)",
      "![Uno](https://ejemplo.com/foto.jpg)",
      "![Uno](/media/foto.webp)",
      "![Uno](foto:../x)",
      "![Uno](javascript:alert(1))",
      "![Uno][ref]",
      "# Título",
      "<script>alert(1)</script>",
      "## Igual\n\n## Igual",
    ]) {
      expect(markdownIssues(body).length, body).toBeGreaterThan(0);
    }
    expect(markdownIssues("Si 3 < 5 y 7 > 2, visite <https://ejemplo.com>.")).toEqual([]);
  });

  it("cambia las referencias por la dirección y quita las que no existen", () => {
    const body = `![Una](foto:${PHOTO})\n\n![Dos](foto:${OTHER})\n\n![Tres](diagrama:tipos)`;
    expect(markdownPhotoIds(body)).toEqual([PHOTO, OTHER]);
    expect(resolveMarkdown(body, (id) => (id === PHOTO ? "/medios/a.webp" : undefined))).toBe(
      "![Una](foto:/medios/a.webp)\n\n\n\n![Tres](diagrama:tipos)",
    );
  });
});

describe("reglas de cada contenido", () => {
  const messages = <K extends keyof typeof fieldTypes>(type: K, changes: Partial<ContentData[K]>) =>
    typeIssues(type, { ...emptyValues(fieldTypes[type].fields), ...changes } as ContentData[K]).map((i) => i.message).join(" | ");

  it("un testimonio o una comparación de facturas necesita su autorización", () => {
    for (const type of ["testimonio", "resultado"] as const) {
      expect(messages(type, {})).toContain("Fecha de la autorización escrita");
      expect(messages(type, {})).toContain("Dónde está guardada");
    }
  });

  it("no compara facturas de épocas distintas", () => {
    const bill = (desde: string, hasta: string, kwh: number) => ({ desde, hasta, kwh, valor: kwh * 1000 });
    const pair = (after: ReturnType<typeof bill>) => ({
      inicio_operacion: "2026-01-15",
      comparaciones: [{ antes: bill("2025-06-01", "2025-06-30", 1000), despues: after }],
    });
    expect(messages("resultado", pair(bill("2026-06-01", "2026-06-30", 400)))).not.toContain("Comparación 1:");
    expect(messages("resultado", pair(bill("2026-10-01", "2026-10-30", 400)))).toContain("misma época");
    expect(messages("resultado", pair(bill("2026-01-01", "2026-01-30", 400)))).toContain("el día en que empezó a operar");
  });

  it("revisa las fechas de los cursos, los enlaces y las direcciones", () => {
    expect(messages("curso", { inicio: "2027-03-10", fin: "2027-03-09", cierre: "2027-03-11" })).toMatch(
      /no puede ser antes del primero.*no puede ser después del primer día/,
    );
    expect(messages("video", { youtube: "https://ejemplo.com" })).toContain("pegue el enlace de un video");
    expect(messages("articulo", { slug: "Título malo", fuentes: [{ titulo: "x", url: "javascript:alert(1)" }] })).toMatch(
      /minúsculas, números y guiones.*https/,
    );
    expect(messages("empresa", { telefono: "320 760", correo: "x" })).toMatch(/\+57.*Correo: no es válido/);
  });

  it("la calculadora exige límites coherentes, fuente y motivo", () => {
    const text = messages("calculadora", { factura: 10, factura_min: 50, factura_max: 20 });
    expect(text).toMatch(/Fuente de los valores.*Motivo del cambio.*entre la mínima y la máxima/);
  });

  it("no permite dos líneas de servicio con la misma dirección", () => {
    const item = { ...emptyValues(fieldTypes.pagina_soluciones.fields), lineas: [] };
    const linea = { ancla: "igual", titulo: "x", texto: "x", incluye: ["x"], tipos: [] };
    expect(messages("pagina_soluciones", { ...item, lineas: [linea, linea] })).toContain("dos con la misma dirección");
  });
});

describe("cronograma: plantilla y estados", () => {
  it("arma las 27 actividades con las fechas de la plantilla de la empresa", () => {
    const stages = stagesFromTemplate("2026-01-05");
    expect(stages).toHaveLength(27);
    expect(constructionTemplate.filter(({ days }) => days === 0).map(({ name }) => name)).toEqual([
      "Instalación del banco de baterías",
    ]);
    expect(stages[0]).toMatchObject({ plannedStart: "2026-01-05", plannedEnd: "2026-01-05" });
    // Ingeniería de detalle: un día después del inicio, 7 días.
    expect(stages[2]).toMatchObject({ plannedStart: "2026-01-06", plannedEnd: "2026-01-12" });
    // Pago total: el último, 2 días, termina el día 42.
    expect(stages.at(-1)).toMatchObject({ plannedStart: "2026-02-14", plannedEnd: "2026-02-15" });
    expect(daysBetween("2026-01-05", "2026-02-15")).toBe(42);
    expect(stages.reduce((sum, { weight }) => sum + weight, 0)).toBe(100);
  });

  it("reparte el peso por igual y calcula el estado", () => {
    expect(evenWeights(3)).toEqual([34, 33, 33]);
    expect(evenWeights(27).reduce((a, b) => a + b, 0)).toBe(100);
    const base = { progress: 0, actualStart: "", plannedEnd: "2026-01-10" };
    expect(stageStatus(base, "2026-01-05")).toBe("sin_empezar");
    expect(stageStatus({ ...base, progress: 30, actualStart: "2026-01-06" }, "2026-01-08")).toBe("en_proceso");
    expect(stageStatus({ ...base, progress: 30 }, "2026-01-11")).toBe("atrasado");
    expect(stageStatus({ ...base, progress: 100 }, "2026-02-01")).toBe("completado");
  });
});

describe("peso automático por fase", () => {
  it("cada fase conserva su peso de la plantilla y lo reparte entre sus actividades", async () => {
    const { autoWeights, templatePhaseWeight, templatePhases } = await import("@/lib/portal/construction-template");
    expect(templatePhases.map((phase) => templatePhaseWeight[phase])).toEqual([20, 8, 48, 24]);
    const stages = stagesFromTemplate("2026-01-05");
    expect(autoWeights(stages)).toEqual(stages.map(({ weight }) => weight));
    // Sin la fase 2, su 8 % se reparte entre las demás.
    const without2 = stages.filter(({ phase }) => phase !== templatePhases[1]);
    expect(autoWeights(without2).reduce((a, b) => a + b, 0)).toBe(100);
  });
});
