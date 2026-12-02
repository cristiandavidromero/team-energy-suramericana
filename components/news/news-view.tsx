import Link from "next/link";

import { MarkdownBody } from "@/components/content/markdown-body";
import { ReviewedDate } from "@/components/content/reviewed-date";
import { CmsPhoto } from "@/components/media/cms-photo";
import { Container } from "@/components/primitives/container";
import { PageHeader } from "@/components/primitives/page-header";
import type { PublicData } from "@/lib/server/site-content";
import type { News } from "@/lib/server/site-collections";

export const newsCrumbs = [
  { label: "Inicio", href: "/" },
  { label: "Noticias", href: "/noticias" },
];

type NewsListProps = { content: PublicData["pagina_noticias"]; news: News[] };

/** Portada de noticias. La usan el sitio y la vista previa del CMS. */
export function NewsList({ content, news }: NewsListProps) {
  return (
    <>
      <PageHeader
        title={content.titulo}
        lead={content.texto}
        crumbs={[{ label: "Inicio", href: "/" }, { label: "Noticias" }]}
      />
      <section aria-label="Noticias">
        <Container size="wide">
          <ul className="divide-y divide-border">
            {news.map(({ slug, data }) => (
              <li key={slug}>
                <article
                  aria-labelledby={`${slug}-title`}
                  className="grid gap-8 py-14 lg:grid-cols-12 lg:items-center lg:gap-10 lg:py-20"
                >
                  {data.foto && (
                    <div className="relative aspect-[3/2] overflow-hidden rounded-md lg:col-span-5">
                      <CmsPhoto photo={data.foto} sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
                    </div>
                  )}
                  <div className={data.foto ? "lg:col-span-6 lg:col-start-7" : "lg:col-span-8"}>
                    <p className="text-sm text-muted-foreground">
                      <ReviewedDate date={data.fecha} />
                    </p>
                    <h2 id={`${slug}-title`} className="mt-3 text-headline">
                      <Link href={`/noticias/${slug}`} className="transition-colors hover:text-sun-300">
                        {data.titulo}
                      </Link>
                    </h2>
                    <p className="mt-5 text-lead text-muted-foreground">{data.resumen}</p>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </>
  );
}

/** Una noticia. La usan el sitio y la vista previa del CMS. */
export function NewsView({ data }: { data: PublicData["noticia"] }) {
  return (
    <>
      <PageHeader title={data.titulo} lead={data.resumen} crumbs={[...newsCrumbs, { label: data.titulo }]}>
        <p className="mt-8 text-sm text-white/65">
          <ReviewedDate date={data.fecha} />
        </p>
      </PageHeader>
      <Container size="wide" className="py-12 sm:py-16 lg:py-20">
        <article className="max-w-[46rem]">
          {data.foto && (
            <div className="relative mb-12 aspect-[3/2] overflow-hidden rounded-md">
              <CmsPhoto photo={data.foto} priority sizes="(min-width: 800px) 46rem, 100vw" className="object-cover" />
            </div>
          )}
          <MarkdownBody markdown={data.texto} />
          {data.fuentes.length > 0 && (
            <footer className="mt-16 border-t border-border pt-8 text-sm leading-relaxed text-muted-foreground">
              <h2 className="font-semibold text-foreground">Fuentes</h2>
              <ul className="mt-3 flex flex-col gap-2">
                {data.fuentes.map((source, i) => (
                  <li key={i}>
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-4 hover:text-sun-300"
                    >
                      {source.titulo}
                    </a>
                  </li>
                ))}
              </ul>
            </footer>
          )}
        </article>
      </Container>
    </>
  );
}
