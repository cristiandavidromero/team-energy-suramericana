import { HomeHero } from "@/components/sections/home-hero";
import { HomeProcess } from "@/components/sections/home-process";
import { HomeProjects } from "@/components/sections/home-projects";
import { HomeServices } from "@/components/sections/home-services";
import { HomeWhySolar } from "@/components/sections/home-why-solar";

// Orden según docs/brief.md §3. "Entidades con las que articulamos" queda
// pendiente hasta tener los logos y el permiso de uso. El llamado final
// a la acción vive en el footer (común a todas las páginas).
export default function HomePage() {
  return (
    <>
      <HomeHero />
      <HomeWhySolar />
      <HomeServices />
      <HomeProjects />
      <HomeProcess />
    </>
  );
}
