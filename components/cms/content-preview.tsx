import { AcademyView } from "@/components/academia/academy-view";
import { ArticlesView } from "@/components/academia/articles-view";
import { ChapterView } from "@/components/academia/chapter-view";
import { VideosView } from "@/components/academia/videos-view";
import { CatalogView } from "@/components/catalog/catalog-view";
import { ProductView } from "@/components/catalog/product-view";
import { ContactView } from "@/components/contact/contact-view";
import { CoursesView } from "@/components/courses/courses-view";
import { CourseView } from "@/components/courses/course-view";
import { NewsList, NewsView } from "@/components/news/news-view";
import { PageHeader } from "@/components/primitives/page-header";
import { Section } from "@/components/primitives/section";
import { ProjectGrid } from "@/components/projects/project-grid";
import { ResultCase } from "@/components/results/result-case";
import { ResultsView } from "@/components/results/results-view";
import { AboutView } from "@/components/sections/about-view";
import { EntitiesCarousel } from "@/components/sections/entities-carousel";
import { HomeCalculator } from "@/components/sections/home-calculator";
import { Testimonials } from "@/components/sections/home-testimonials";
import { HomeView } from "@/components/sections/home-view";
import { SolutionsView } from "@/components/sections/solutions-view";
import type { FieldTypeName } from "@/lib/cms/definitions";
import { cachedToday, isOpen } from "@/lib/courses";
import { getProjects } from "@/lib/server/public-projects";
import {
  getChapters,
  getCourses,
  getNews,
  getProducts,
  getResults,
  getVideos,
  toChapter,
  toCourse,
  toProduct,
  toResult,
  toVideo,
} from "@/lib/server/site-collections";
import { getSection, type PublicData } from "@/lib/server/site-content";

import { CalculatorCheck } from "./calculator-check";

/** Contenido de la vista previa: un tipo con sus datos. */
export type PreviewItem = { [K in FieldTypeName]: { type: K; data: PublicData[K] } }[FieldTypeName];

/** En un borrador puede faltar la dirección. */
const DRAFT_SLUG = "borrador";

/**
 * Muestra un borrador con las mismas vistas del sitio. Lo demás de la página es
 * lo que está publicado.
 */
export async function ContentPreview({ item }: { item: PreviewItem }) {
  switch (item.type) {
    case "producto": {
      const product = toProduct({ slug: item.data.slug || DRAFT_SLUG, data: item.data });
      return <ProductView product={product} company={await getSection("empresa")} />;
    }
    case "articulo": {
      const [chapters, { articulos }] = await Promise.all([getChapters(), getSection("pagina_academia")]);
      const index = chapters.findIndex((chapter) => chapter.slug === item.data.slug);
      const number = index === -1 ? chapters.length + 1 : index + 1;
      const chapter = toChapter({ slug: item.data.slug || DRAFT_SLUG, data: item.data }, number);
      return <ChapterView chapter={chapter} disclaimer={articulos.aviso} />;
    }
    case "video": {
      const { videos } = await getSection("pagina_academia");
      return <VideosView content={videos} videos={[toVideo({ slug: DRAFT_SLUG, data: item.data })]} />;
    }
    case "curso": {
      const [today, { cursos }, company] = await Promise.all([
        cachedToday(),
        getSection("pagina_academia"),
        getSection("empresa"),
      ]);
      const course = toCourse({ slug: item.data.slug || DRAFT_SLUG, data: item.data });
      return (
        <CourseView course={course} open={isOpen(course, today)} enrollment={cursos.preinscripcion} company={company} />
      );
    }
    case "resultado": {
      const result = toResult({ slug: item.data.slug || DRAFT_SLUG, data: item.data });
      return (
        <Section aria-label="Comparación de facturas">
          {result ? <ResultCase result={result} /> : <p>Complete una comparación de facturas para ver el resultado.</p>}
        </Section>
      );
    }
    case "noticia":
      return <NewsView data={item.data} />;
    case "testimonio":
      return <Testimonials items={[item.data]} />;

    case "empresa":
      return <ContactView content={await getSection("pagina_contacto")} company={item.data} />;
    case "pagina_inicio":
      return <HomePreview content={item.data} />;
    case "pagina_soluciones":
      return <SolutionsView content={item.data} process={(await getSection("pagina_inicio")).proceso} />;
    case "pagina_proyectos":
      return (
        <>
          <PageHeader
            title={item.data.titulo}
            lead={item.data.texto}
            crumbs={[{ label: "Inicio", href: "/" }, { label: "Proyectos" }]}
          />
          <Section tone="paper" aria-label="Portafolio">
            <ProjectGrid projects={await getProjects()} />
          </Section>
        </>
      );
    case "pagina_nosotros":
      return <AboutView content={item.data} />;
    case "pagina_contacto":
      return <ContactView content={item.data} company={await getSection("empresa")} />;
    case "pagina_catalogo":
      return <CatalogView content={item.data} products={await getProducts()} company={await getSection("empresa")} />;
    case "pagina_academia": {
      const [videos, chapters, courses, today, company] = await Promise.all([
        getVideos(),
        getChapters(),
        getCourses(),
        cachedToday(),
        getSection("empresa"),
      ]);
      return (
        <>
          <PageLabel>Portada de la Academia</PageLabel>
          <AcademyView content={item.data} videos={videos} chapters={chapters} courses={courses} />
          <PageLabel>Página de artículos</PageLabel>
          <ArticlesView content={item.data.articulos} chapters={chapters} />
          <Section aria-label="Aviso al final de cada artículo">
            <p className="max-w-[46rem] text-sm leading-relaxed text-muted-foreground">{item.data.articulos.aviso}</p>
          </Section>
          <PageLabel>Página de videos</PageLabel>
          <VideosView content={item.data.videos} videos={videos} />
          <PageLabel>Página de cursos</PageLabel>
          <CoursesView content={item.data.cursos} courses={courses} today={today} company={company} />
        </>
      );
    }
    case "pagina_resultados":
      return <ResultsView content={item.data} results={await getResults()} />;
    case "pagina_noticias":
      return <NewsList content={item.data} news={await getNews()} />;
    case "entidades":
      return <EntitiesCarousel content={item.data} />;
    case "calculadora": {
      const [published, home] = await Promise.all([getSection("calculadora"), getSection("pagina_inicio")]);
      return (
        <>
          <CalculatorCheck published={published} draft={item.data} />
          <HomeCalculator intro={home.calculadora} settings={item.data} />
        </>
      );
    }
  }
}

async function HomePreview({ content }: { content: PublicData["pagina_inicio"] }) {
  const [entities, calculator, solutions, projectsIntro] = await Promise.all([
    getSection("entidades"),
    getSection("calculadora"),
    getSection("pagina_soluciones"),
    getSection("pagina_proyectos"),
  ]);
  return (
    <HomeView
      content={content}
      entities={entities}
      calculator={calculator}
      audiences={solutions.publicos}
      projectsIntro={projectsIntro}
    />
  );
}

function PageLabel({ children }: { children: React.ReactNode }) {
  return <p className="bg-sun-500/15 px-5 py-3 text-center text-sm font-medium">{children}</p>;
}
