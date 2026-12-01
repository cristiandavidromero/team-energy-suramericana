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

  {
    id: "obra-urbana-2",
    src: "CEREBROS MARKETING/DJI_0906.JPG",
    out: "obra/cubiertas-urbanas-2.webp",
    alt: "Paneles solares instalados sobre varias cubiertas de una edificación urbana",
  },
  {
    id: "obra-urbana-cenital",
    src: "CEREBROS MARKETING/DJI_0915.JPG",
    out: "obra/cubiertas-urbanas-cenital.webp",
    alt: "Vista cenital de cubiertas con paneles solares en una manzana urbana",
  },
  {
    id: "obra-rural-2",
    src: "CEREBROS MARKETING/DJI_0924.JPG",
    out: "obra/cubierta-rural-2.webp",
    alt: "Vista cenital de un sistema solar sobre la cubierta de una construcción rural",
  },
  {
    id: "obra-rural-3",
    src: "CEREBROS MARKETING/DJI_0928.JPG",
    out: "obra/cubierta-rural-3.webp",
    alt: "Paneles solares sobre teja roja en una finca, con potrero al fondo",
  },

  {
    id: "dji-0907",
    src: "CEREBROS MARKETING/DJI_0907.JPG",
    out: "obra/dji-0907.webp",
    alt: "Paneles solares sobre cubiertas metálicas, vista aérea",
  },
  {
    id: "dji-0911",
    src: "CEREBROS MARKETING/DJI_0911.JPG",
    out: "obra/dji-0911.webp",
    alt: "Detalle aéreo de arreglos de paneles sobre cubiertas",
  },

  // Imágenes por proyecto del brochure 2026, pág. 5 (assets/brochure)
  {
    id: "villamizar-paneles",
    src: "assets/brochure/hotel-villamizar.jpg",
    local: true,
    out: "proyectos/hotel-villamizar/paneles.webp",
    alt: "Paneles solares instalados en la cubierta del Hotel Villamizar",
  },
  {
    id: "herblan-paneles",
    src: "assets/brochure/hotel-herblan.jpg",
    local: true,
    out: "proyectos/hotel-herblan/paneles.webp",
    alt: "Paneles solares sobre la cubierta azul del Hotel Herblan",
  },
  {
    id: "herblan-fachada",
    src: "assets/brochure/hotel-herblan-fachada.jpg",
    local: true,
    out: "proyectos/hotel-herblan/fachada.webp",
    alt: "Fachada del Hotel Herblan con su letrero iluminado",
  },
  {
    id: "esperanza-cubierta",
    src: "assets/brochure/alcaldia-la-esperanza.jpg",
    local: true,
    out: "proyectos/alcaldia-la-esperanza/cubierta.webp",
    alt: "Vista aérea de los paneles solares en la cubierta azul de la Alcaldía de La Esperanza",
  },
  {
    id: "impresion-paneles",
    src: "assets/brochure/impresion-digital.jpg",
    local: true,
    out: "proyectos/impresion-digital/paneles.webp",
    alt: "Paneles solares sobre estructura inclinada en la cubierta de Impresión Digital",
  },
  {
    id: "eco-sun-plano",
    src: "assets/brochure/eco-sun-plano.jpg",
    local: true,
    out: "proyectos/eco-sun/plano.webp",
    alt: "Vista general del plano de canalización del proyecto ECO SUN",
  },

  // Catálogo TESA. La composición de 4 vistas se recorta con `crop`.
  {
    id: "tesa-3000-frente",
    src: "Tesa 3000/WhatsApp Image 2026-10-15 at 6.03.14 PM.jpeg",
    out: "catalogo/tesa-3000/frente.webp",
    alt: "Vista frontal de la TESA 3000",
  },
  {
    id: "tesa-3000-lateral",
    src: "Tesa 3000/WhatsApp Image 2026-10-15 at 6.03.14 PM (1).jpeg",
    crop: { left: 0, top: 534, width: 762, height: 490 },
    out: "catalogo/tesa-3000/lateral.webp",
    alt: "Vista lateral de la TESA 3000",
  },
  {
    id: "tesa-3000-posterior",
    src: "Tesa 3000/WhatsApp Image 2026-10-15 at 6.03.14 PM (1).jpeg",
    crop: { left: 0, top: 0, width: 762, height: 524 },
    out: "catalogo/tesa-3000/posterior.webp",
    alt: "Vista posterior de la TESA 3000",
  },
  {
    id: "tesa-3000-superior",
    src: "Tesa 3000/WhatsApp Image 2026-10-15 at 6.03.14 PM (1).jpeg",
    crop: { left: 774, top: 534, width: 762, height: 490 },
    out: "catalogo/tesa-3000/superior.webp",
    alt: "Vista superior de la TESA 3000",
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
    // Está en la raíz de recursosTeamEnergy, dos niveles arriba de la carpeta de origen.
    src: "../../6. TEAMENERGY.mp4",
    out: "hero/team-energy",
    // Pieza editada completa. El póster es el primer cuadro, para que no se note el arranque.
    start: 0,
    duration: 28.7,
    posterAt: 0,
    crf: { 1080: 34, 720: 31 },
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
  {
    id: "tauramena-vuelo",
    src: "GD Tauramena/2026_09_20_15_37_48.mp4",
    out: "proyectos/gd1-tauramena/vuelo",
    start: 0,
    duration: 13.5,
    posterAt: 3,
    heights: [720], // el original es 720p
  },
  {
    id: "obra-cubiertas",
    src: "CEREBROS MARKETING/DJI_0900.MP4",
    out: "obra/cubiertas-urbanas",
    start: 2,
    duration: 20,
    posterAt: 8,
  },
  {
    // Presentador en cubierta (dos clips 4K HDR con audio, unidos en uno).
    id: "presentador",
    srcs: [
      { src: "CEREBROS MARKETING/C3523.MP4" },
      { src: "CEREBROS MARKETING/C3524.MP4" },
    ],
    out: "equipo/presentacion",
    posterAt: 1.5,
    audio: true,
    hdr: true,
  },
];
