import { DownloadIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { formatMoment } from "@/lib/format-moment";
import { formatBytes } from "@/lib/portal/file-limits";
import { filePath } from "@/lib/portal/paths";
import type { ClientFile } from "@/lib/server/private-projects";

function FileLink({ file, title, latest }: { file: ClientFile; title: string; latest: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <a
        href={filePath(file.id)}
        target={file.image ? "_blank" : undefined}
        className={buttonVariants({ variant: latest ? "outline" : "ghost" })}
      >
        <DownloadIcon data-icon="inline-start" aria-hidden />
        {file.image ? "Abrir" : "Descargar"}
        <span className="sr-only">
          {" "}
          {title}, versión {file.number}
          {file.image && ", en otra pestaña"}
        </span>
      </a>
      <p className="text-sm text-muted-foreground">
        Versión {file.number}, {formatBytes(file.bytes)}, {formatMoment(file.createdAt)}
      </p>
    </div>
  );
}

/** El archivo más reciente y, aparte, las versiones anteriores. */
export function FileList({ files, title }: { files: ClientFile[]; title: string }) {
  if (files.length === 0) return null;
  const [latest, ...older] = files;
  return (
    <div className="mt-5">
      <FileLink file={latest} title={title} latest />
      {older.length > 0 && (
        <details className="mt-2">
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm underline underline-offset-4 hover:text-sun-300">
            Ver las versiones anteriores ({older.length})
            <span className="sr-only"> de {title}</span>
          </summary>
          <ul className="mt-1 flex flex-col gap-2">
            {older.map((file) => (
              <li key={file.id}>
                <FileLink file={file} title={title} latest={false} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
