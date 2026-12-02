import Image from "next/image";
import Link from "next/link";
import Markdown, { defaultUrlTransform, type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import { Diagram } from "@/components/academia/diagrams";
import { DIAGRAM_PREFIX, diagramNames, headingId, isDiagram, PHOTO_PREFIX } from "@/lib/cms/markdown";
import { assertPublicFile } from "@/lib/content-files";
import { usesCms } from "@/lib/server/site-content";
import { youtubeId } from "@/lib/youtube";

import { YouTubeEmbed } from "./youtube-embed";

type HastNode = { type: string; value?: string; tagName?: string; children?: HastNode[] };

function textOf(node: HastNode | undefined): string {
  if (!node) return "";
  return node.value ?? (node.children ?? []).map(textOf).join("");
}

/**
 * Con los archivos, un error detiene la compilación y se corrige antes de
 * publicar. El CMS revisa el texto antes; si algo falla, solo se omite la
 * imagen, para no dejar fuera de servicio una página publicada.
 */
function invalid(message: string) {
  if (!usesCms()) throw new Error(message);
  console.error("[contenido]", message);
  return null;
}

/** `![descripción](origen)`: diagrama, video de YouTube o foto propia. */
function Media({ src, alt }: { src: string; alt: string }) {
  if (!alt) return invalid(`Falta la descripción de "${src}". Escríbala entre los corchetes: ![descripción](...)`);

  if (src.startsWith(DIAGRAM_PREFIX)) {
    const name = src.slice(DIAGRAM_PREFIX.length);
    if (!isDiagram(name)) {
      return invalid(`No existe el diagrama "${name}". Opciones: ${diagramNames.join(", ")}.`);
    }
    return <Diagram name={name} label={alt} />;
  }

  const videoId = youtubeId(src);
  if (videoId) {
    return <YouTubeEmbed id={videoId} title={alt} className="my-10" />;
  }

  // Foto de la biblioteca: `resolveMarkdown` ya comprobó que existe.
  if (src.startsWith(PHOTO_PREFIX)) return <Photo src={src.slice(PHOTO_PREFIX.length)} alt={alt} />;

  if (!src.startsWith("/media/")) {
    return invalid(`"${src}" no es válido. Use una foto de /media/, un video de YouTube o un diagrama.`);
  }
  if (!usesCms()) assertPublicFile(src);
  return <Photo src={src} alt={alt} />;
}

function Photo({ src, alt }: { src: string; alt: string }) {
  return (
    <Image
      src={src}
      alt={alt}
      width={1600}
      height={1000}
      sizes="(min-width: 1024px) 46rem, 100vw"
      className="my-10 h-auto w-full rounded-md"
    />
  );
}

const components: Components = {
  h2: ({ node, children }) => (
    <h2 id={headingId(textOf(node as HastNode | undefined))} className="mt-16 scroll-mt-28 text-title text-foreground first:mt-0 sm:text-[1.875rem]">
      {children}
    </h2>
  ),
  h3: ({ children }) => <h3 className="mt-10 font-heading text-xl font-bold text-foreground">{children}</h3>,
  p: ({ node, children }) => {
    const only = node?.children.length === 1 ? node.children[0] : undefined;
    // Una imagen sola no va dentro de un párrafo (el diagrama es un <figure>).
    if (only?.type === "element" && only.tagName === "img") return <>{children}</>;
    return <p className="mt-5 text-pretty">{children}</p>;
  },
  ul: ({ children }) => <ul className="mt-5 flex list-disc flex-col gap-2.5 pl-5 marker:text-sun-500">{children}</ul>,
  ol: ({ children }) => (
    <ol className="mt-5 flex list-decimal flex-col gap-2.5 pl-6 marker:font-semibold marker:text-sun-500">{children}</ol>
  ),
  strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
  blockquote: ({ children }) => (
    <blockquote className="my-8 rounded-md bg-sun-500/10 px-6 pt-1 pb-6 text-foreground">{children}</blockquote>
  ),
  table: ({ children }) => (
    <div
      role="region"
      aria-label="Tabla; desplácese hacia los lados si no la ve completa"
      tabIndex={0}
      className="my-8 overflow-x-auto rounded-md border border-border"
    >
      <table className="w-full min-w-[34rem] border-collapse text-left text-base leading-snug">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-card text-foreground">{children}</thead>,
  th: ({ children }) =>
    children ? (
      <th scope="col" className="px-4 py-3.5 font-semibold">
        {children}
      </th>
    ) : (
      <td className="px-4 py-3.5" />
    ),
  td: ({ children }) => <td className="border-t border-border px-4 py-3.5 align-top">{children}</td>,
  a: ({ href = "", children }) => {
    const className = "font-medium text-sun-300 underline underline-offset-4 hover:text-sun-500";
    return href.startsWith("/") ? (
      <Link href={href} className={className}>
        {children}
      </Link>
    ) : (
      <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  },
  img: ({ src, alt }) => <Media src={typeof src === "string" ? src : ""} alt={alt ?? ""} />,
};

/** Muestra el texto Markdown de un capítulo o producto con el estilo del sitio. */
export function MarkdownBody({ markdown }: { markdown: string }) {
  return (
    <div className="text-[1.0625rem] leading-relaxed text-foreground/80 [&>:first-child]:mt-0 [&>p:first-child]:text-lead [&>p:first-child]:text-foreground">
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={components}
        urlTransform={(url) => 
          url.startsWith(DIAGRAM_PREFIX) || url.startsWith(PHOTO_PREFIX) ? url : defaultUrlTransform(url)
        }
      >
        {markdown}
      </Markdown>
    </div>
  );
}
