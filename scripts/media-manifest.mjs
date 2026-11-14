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
    id: "obra-urbana-3",
    src: "CEREBROS MARKETING/DJI_0910.JPG",
    out: "obra/cubiertas-urbanas-3.webp",
    alt: "Vista aérea de módulos fotovoltaicos distribuidos en cubiertas metálicas",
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
    id: "obra-planta-2",
    src: "CEREBROS MARKETING/DJI_0917.JPG",
    out: "obra/planta-rural-2.webp",
    alt: "Instalación en planta rural con vista a la sabana",
  },
  {
    id: "obra-comercial",
    src: "CEREBROS MARKETING/dji_fly_20260120_104813_0_1768924093296_photo_low_quality.jpg",
    out: "obra/cubierta-comercial.webp",
    alt: "Arreglo de paneles solares sobre la cubierta de un local comercial",
  },
  {
    id: "obra-comercial-2",
    src: "CEREBROS MARKETING/dji_fly_20260120_105057_0_1768924257685_photo_low_quality.jpg",
    out: "obra/cubierta-comercial-2.webp",
    alt: "Vista aérea de paneles solares sobre cubiertas comerciales en zona urbana",
  },
  {
    id: "obra-comercial-3",
    src: "CEREBROS MARKETING/dji_fly_20260120_105121_0_1768924281435_photo_low_quality.jpg",
    out: "obra/cubierta-comercial-3.webp",
    alt: "Dos arreglos de paneles solares sobre cubiertas de teja roja",
  },

  {
    id: "dji-0907",
    src: "CEREBROS MARKETING/DJI_0907.JPG",
    out: "obra/dji-0907.webp",
    alt: "Paneles solares sobre cubiertas metálicas, vista aérea",
  },
  {
    id: "dji-0908",
    src: "CEREBROS MARKETING/DJI_0908.JPG",
    out: "obra/dji-0908.webp",
    alt: "Módulos fotovoltaicos en varias cubiertas de la edificación",
  },
  {
    id: "dji-0911",
    src: "CEREBROS MARKETING/DJI_0911.JPG",
    out: "obra/dji-0911.webp",
    alt: "Detalle aéreo de arreglos de paneles sobre cubiertas",
  },
  {
    id: "dji-0912",
    src: "CEREBROS MARKETING/DJI_0912.JPG",
    out: "obra/dji-0912.webp",
    alt: "Arreglos de paneles solares sobre la cubierta, vista cenital",
  },
  {
    id: "dji-0916",
    src: "CEREBROS MARKETING/DJI_0916.JPG",
    out: "obra/dji-0916.webp",
    alt: "Vista cenital de la edificación con paneles solares en sus cubiertas",
  },
  {
    id: "dji-0929",
    src: "CEREBROS MARKETING/DJI_0929.JPG",
    out: "obra/dji-0929.webp",
    alt: "Sistema solar sobre cubierta de teja en zona rural",
  },
  {
    id: "dji-0939",
    src: "CEREBROS MARKETING/DJI_0939.JPG",
    out: "obra/dji-0939.webp",
    alt: "Vista aérea de la planta con paneles solares y su entorno rural",
  },
  {
    id: "fly-105032",
    src: "CEREBROS MARKETING/dji_fly_20260120_105032_0_1768924232433_photo_low_quality.jpg",
    out: "obra/fly-105032.webp",
    alt: "Vista cenital de cubiertas con paneles solares en el casco urbano",
  },
  {
    id: "fly-105048",
    src: "CEREBROS MARKETING/dji_fly_20260120_105048_0_1768924248028_photo_low_quality.jpg",
    out: "obra/fly-105048.webp",
    alt: "Paneles solares sobre cubierta de teja roja, vista aérea",
  },
  {
    id: "fly-105119",
    src: "CEREBROS MARKETING/dji_fly_20260120_105119_0_1768924279152_photo_low_quality.jpg",
    out: "obra/fly-105119.webp",
    alt: "Arreglos de paneles solares sobre cubiertas de teja roja",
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
