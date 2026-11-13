// Selección de fotos y videos para el sitio (Hito 4).
// `src` es relativo a la carpeta "18. Material fotografico".
// Para cambiar una foto: edite esta lista y ejecute `npm run media`.

export const images = [
  // GD1 Tauramena (fotos reales de obra)
  {
    id: "tauramena-parque",
    src: "GD Tauramena/org_07394e5cb1a55562_1789936504000.jpg",
    out: "proyectos/gd1-tauramena/parque.webp",
    alt: "Vista aérea del parque solar GD1 Tauramena con sus filas de paneles fotovoltaicos",
  },
  {
    id: "tauramena-filas",
    src: "GD Tauramena/org_20e30f05f1f2b02a_1789936402000.jpg",
    out: "proyectos/gd1-tauramena/filas.webp",
    alt: "Filas de paneles del generador distribuido GD1 Tauramena vistas desde un dron",
  },
  {
    id: "tauramena-entrega",
    src: "GD Tauramena/org_398857af39d5fa66_1789936548000.jpg",
    out: "proyectos/gd1-tauramena/entrega.webp",
    alt: "Equipo con pancartas frente a los paneles del parque solar GD1 Tauramena",
  },
  {
    id: "tauramena-transformacion",
    src: "GD Tauramena/org_c5dfe13f0a429be0_1789936652000.jpg",
    out: "proyectos/gd1-tauramena/transformacion.webp",
    alt: "Celda de transformación y cerramiento perimetral del parque solar GD1 Tauramena",
  },
  {
    id: "tauramena-equipo",
    src: "GD Tauramena/org_74a2b8525c601806_1789936462000.jpg",
    out: "proyectos/gd1-tauramena/equipo.webp",
    alt: "Equipo de trabajo con cascos durante la entrega del parque solar GD1 Tauramena",
  },

  // GD + BESS Maní (renders del diseño)
  {
    id: "mani-completo",
    src: "MANI/Proyecto completo.jpg",
    out: "proyectos/gd-bess-mani/proyecto-completo.webp",
    alt: "Render del diseño completo del parque solar GD + BESS Maní",
    maxWidth: 2800,
  },
  {
    id: "mani-planta",
    src: "MANI/6.jpg",
    out: "proyectos/gd-bess-mani/planta.webp",
    alt: "Render aéreo de la distribución de paneles del proyecto GD + BESS Maní",
  },
  {
    id: "mani-inversores",
    src: "MANI/2.jpg",
    out: "proyectos/gd-bess-mani/inversores.webp",
    alt: "Render de la estación de inversores entre las filas de paneles del proyecto Maní",
  },
  {
    id: "mani-casa-maquinas",
    src: "MANI/Casa de maquinas.jpg",
    out: "proyectos/gd-bess-mani/casa-de-maquinas.webp",
    alt: "Render de la casa de máquinas y la conexión a la red del proyecto Maní",
  },
  {
    id: "mani-bess",
    src: "MANI/8.jpg",
    out: "proyectos/gd-bess-mani/almacenamiento.webp",
    alt: "Render de los contenedores de almacenamiento BESS del proyecto Maní",
  },

  // Obra general (tomas de dron sin proyecto asociado en el brochure)
  {
    id: "obra-urbana",
    src: "CEREBROS MARKETING/DJI_0909.JPG",
    out: "obra/cubiertas-urbanas.webp",
    alt: "Vista aérea de paneles solares instalados sobre cubiertas de una edificación urbana",
  },
  {
    id: "obra-rural",
    src: "CEREBROS MARKETING/DJI_0926.JPG",
    out: "obra/cubierta-rural.webp",
    alt: "Sistema solar instalado sobre la cubierta de una construcción rural junto a un potrero",
  },
  {
    id: "obra-planta",
    src: "CEREBROS MARKETING/DJI_0934.JPG",
    out: "obra/planta-rural.webp",
    alt: "Vista aérea de una planta con paneles solares en zona rural",
  },

  // Equipo
  {
    id: "equipo",
    src: "Equipo/equipo TESA.jpeg",
    out: "equipo/equipo.webp",
    alt: "Integrantes del equipo de TEAM ENERGY SURAMÉRICA con camisas de la empresa",
  },
  {
    id: "equipo-campo",
    src: "Equipo/Proposito.jpeg",
    out: "equipo/en-campo.webp",
    alt: "Ingenieros con casco recorriendo un parque solar en construcción",
  },
  {
    id: "oficina",
    src: "Equipo/Lugar.jpeg",
    out: "equipo/oficina-yopal.webp",
    alt: "Fachada de la oficina de TEAM ENERGY SURAMÉRICA en la Calle 24 de Yopal",
  },
];

export const videos = [
  {
    id: "hero",
    src: "GD Tauramena/org_ba4dabce62c4eefa_1789936680000.mp4",
    out: "hero/tauramena",
    // Segundos a usar del original
    start: 0,
    duration: 13.5,
    posterAt: 0.4,
  },
  {
    id: "tauramena-montaje",
    src: "CEREBROS MARKETING/DJI_0026.MP4",
    out: "proyectos/gd1-tauramena/montaje",
    // Montaje de la celda de transformación con grúa (dron)
    start: 4,
    duration: 22,
    posterAt: 6,
  },
];
