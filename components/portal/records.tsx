import { formatDay } from "@/lib/portal/format-day";
import type { RecordKind } from "@/lib/portal/kinds";
import { optionLabel } from "@/lib/portal/option-label";
import { filePath } from "@/lib/portal/paths";
import { recordTitle, recordTypes, type RecordData } from "@/lib/portal/record-types";
import type { ClientRecord } from "@/lib/server/private-projects";

import { FileList } from "./file-list";
import { PhotoGrid } from "./photo-grid";

// Un módulo del portal. Los datos llegan ya filtrados por el servicio.

type Fact = { label: string; value: string | false; mono?: boolean };

/** Pares de dato y valor. Los vacíos no se muestran. */
function Facts({ items }: { items: Fact[] }) {
  const known = items.filter((item) => item.value);
  if (known.length === 0) return null;
  return (
    <dl className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-[auto_1fr]">
      {known.map(({ label, value, mono }) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className={mono ? "font-mono break-words" : "break-words"}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const day = (value: string) => value && formatDay(value);

function Paragraph({ children }: { children: string }) {
  return children ? <p className="mt-4 max-w-2xl leading-relaxed whitespace-pre-line">{children}</p> : null;
}

function DocumentDetails({ data }: { data: RecordData["documento"] }) {
  return (
    <>
      <p className="mt-1 text-muted-foreground">
        {optionLabel(recordTypes.documento.fields.categoria, data.categoria)}
      </p>
      <Paragraph>{data.descripcion}</Paragraph>
    </>
  );
}

function ProcedureDetails({ data }: { data: RecordData["tramite"] }) {
  return (
    <>
      <Facts
        items={[
          { label: "Fecha", value: day(data.fecha) },
          { label: "Estado", value: optionLabel(recordTypes.tramite.fields.estado, data.estado) },
          { label: "Radicado", value: data.radicado, mono: true },
        ]}
      />
      <Paragraph>{data.descripcion}</Paragraph>
    </>
  );
}

function CertificationDetails({ data }: { data: RecordData["certificacion"] }) {
  return (
    <Facts
      items={[
        { label: "Estado", value: optionLabel(recordTypes.certificacion.fields.estado, data.estado) },
        { label: "Entidad", value: data.entidad },
        { label: "Emisión", value: day(data.emision) },
        { label: "Vencimiento", value: day(data.vencimiento) },
      ]}
    />
  );
}

function EquipmentDetails({ data }: { data: RecordData["equipo"] }) {
  return (
    <>
      <Facts
        items={[
          { label: "Marca", value: data.marca },
          { label: "Modelo", value: data.modelo, mono: true },
          { label: "Cantidad", value: data.cantidad !== null && String(data.cantidad), mono: true },
        ]}
      />
      {data.seriales && (
        <details className="mt-3">
          <summary className="inline-flex min-h-11 cursor-pointer items-center underline underline-offset-4 hover:text-sun-300">
            Ver los seriales<span className="sr-only"> de {data.tipo}</span>
          </summary>
          <p className="mt-2 font-mono text-sm leading-relaxed break-all whitespace-pre-line">{data.seriales}</p>
        </details>
      )}
    </>
  );
}

function WarrantyDetails({ data }: { data: RecordData["garantia"] }) {
  return (
    <>
      <Facts
        items={[
          { label: "La ofrece", value: data.emisor },
          { label: "Desde", value: day(data.inicio) },
          { label: "Hasta", value: day(data.fin) },
        ]}
      />
      <p className="mt-6 font-medium">Alcance</p>
      <p className="mt-1 max-w-2xl leading-relaxed whitespace-pre-line">{data.alcance}</p>
      <p className="mt-6 font-medium">Condiciones</p>
      <p className="mt-1 max-w-2xl leading-relaxed whitespace-pre-line">{data.condiciones}</p>
    </>
  );
}

function Details({ kind, data }: Pick<ClientRecord, "kind" | "data">) {
  switch (kind) {
    case "documento":
      return <DocumentDetails data={data as RecordData["documento"]} />;
    case "tramite":
      return <ProcedureDetails data={data as RecordData["tramite"]} />;
    case "certificacion":
      return <CertificationDetails data={data as RecordData["certificacion"]} />;
    case "equipo":
      return <EquipmentDetails data={data as RecordData["equipo"]} />;
    case "garantia":
      return <WarrantyDetails data={data as RecordData["garantia"]} />;
    // Las fotos van en una cuadrícula y las visitas, en su propia lista.
    case "foto":
    case "mantenimiento":
      return null;
  }
}

type MaintenanceProps = { records: ClientRecord[]; today: string; headingLevel: "h2" | "h3" };

/** Próximas visitas, de la más cercana a la más lejana, y después el historial. */
function Maintenance({ records, today, headingLevel: Heading }: MaintenanceProps) {
  const data = (record: ClientRecord) => record.data as RecordData["mantenimiento"];
  const upcoming = records
    .filter((record) => data(record).estado === "programado" && data(record).fecha >= today)
    .toReversed();
  const history = records.filter((record) => !upcoming.includes(record));
  const Item = Heading === "h2" ? "h3" : "h4";
  const fields = recordTypes.mantenimiento.fields;

  const list = (items: ClientRecord[]) => (
    <ul className="mt-6 divide-y divide-border border-y border-border">
      {items.map((record) => {
        const visit = data(record);
        const title = `${optionLabel(fields.tipo, visit.tipo)}, ${formatDay(visit.fecha)}`;
        return (
          <li key={record.id} className="py-8">
            <Item className="text-title break-words">{title}</Item>
            <p className="mt-1 text-muted-foreground">{optionLabel(fields.estado, visit.estado)}</p>
            <Paragraph>{visit.descripcion}</Paragraph>
            {visit.hallazgos && (
              <>
                <p className="mt-6 font-medium">Hallazgos y recomendaciones</p>
                <p className="mt-1 max-w-2xl leading-relaxed whitespace-pre-line">{visit.hallazgos}</p>
              </>
            )}
            <FileList files={record.files} title={title} />
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="flex flex-col gap-14">
      <section>
        <Heading className="text-title">Próximas visitas</Heading>
        {upcoming.length > 0 ? list(upcoming) : <p className="mt-4 text-muted-foreground">No hay visitas programadas.</p>}
      </section>
      {history.length > 0 && (
        <section>
          <Heading className="text-title">Historial</Heading>
          {list(history)}
        </section>
      )}
    </div>
  );
}

/** Explica qué es cada módulo, si hace falta. */
export const kindNote: Partial<Record<RecordKind, string>> = {
  certificacion:
    "Estos son los documentos registrados para su proyecto. Para confirmar si se cumple una norma, revise cada documento con quien lo emitió.",
  garantia: "Las condiciones completas están en el documento de cada garantía.",
};

export const emptyText: Record<RecordKind, string> = {
  documento: "Todavía no hay documentos para mostrar.",
  tramite: "Todavía no hay avances del trámite para mostrar.",
  certificacion: "Todavía no hay certificaciones para mostrar.",
  equipo: "Todavía no hay equipos para mostrar.",
  garantia: "Todavía no hay garantías para mostrar.",
  foto: "Todavía no hay fotos para mostrar.",
  mantenimiento: "Todavía no hay visitas de mantenimiento para mostrar.",
};

type RecordsProps = {
  kind: RecordKind;
  records: ClientRecord[];
  /** Hoy en Colombia. */
  today: string;
  headingLevel?: "h2" | "h3";
};

export function Records({ kind, records, today, headingLevel: Heading = "h2" }: RecordsProps) {
  const own = records.filter((record) => record.kind === kind);
  if (own.length === 0) return <p className="text-muted-foreground">{emptyText[kind]}</p>;
  if (kind === "mantenimiento") return <Maintenance records={own} today={today} headingLevel={Heading} />;

  if (kind === "foto") {
    return (
      <PhotoGrid
        photos={own.map(({ id, data, stage, files }) => {
          const photo = data as RecordData["foto"];
          return {
            id,
            src: filePath(files[0].id),
            description: photo.descripcion,
            details: [formatDay(photo.fecha), stage].filter(Boolean).join(", "),
          };
        })}
      />
    );
  }
  return (
    <ul className="divide-y divide-border border-y border-border">
      {own.map((record) => {
        const title = recordTitle(kind, record.data);
        return (
          <li key={record.id} className="py-8">
            <Heading className="text-title break-words">
              {kind === "equipo" ? (record.data as RecordData["equipo"]).tipo : title}
            </Heading>
            <Details kind={kind} data={record.data} />
            <FileList files={record.files} title={title} />
          </li>
        );
      })}
    </ul>
  );
}
