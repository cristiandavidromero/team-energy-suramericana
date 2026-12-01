// Textos y datos de las secciones fijas, con los mismos campos del CMS.
// El sitio los usa cuando el CMS está apagado, y `npm run cms:importar` los pasa
// a la base. Después de activar el CMS, cambiar este archivo no cambia el sitio.
// Fuente: brochure 2026 y sitio anterior (docs/brief.md §3 y §4).

import type { ContentData } from "@/lib/cms/definitions";
import type { ClipRef, PhotoRef } from "@/lib/cms/fields";
import type { SingleType } from "@/lib/cms/type-names";

import { logos, type LogoId } from "./logos";
import { mediaImages, mediaVideos } from "./media.generated";

// Aquí, el identificador de un archivo es su dirección. La importación lo cambia
// por el de la biblioteca.

function pic(id: keyof typeof mediaImages): PhotoRef {
  return { assetId: mediaImages[id].src, alt: mediaImages[id].alt };
}

function vid(id: keyof typeof mediaVideos): ClipRef {
  return { assetId: mediaVideos[id].src1080 };
}

function logo(id: LogoId, nombre: string) {
  return { nombre, logo: { assetId: logos[id].src, alt: nombre } };
}

export const fileSingles: { [K in SingleType]: ContentData[K] } = {
  empresa: {
    // TODO(confirmar): el brochure y la web anterior no coinciden.
    //   Brochure: +57 320 760 6785 · teamenergycomercial@gmail.com
    //   Web vieja: +57 322 760 6774 · teamenergysuramerica@gmail.com
    // Se usan los del brochure (material más reciente) hasta confirmar.
    telefono: "+573207606785",
    correo: "teamenergycomercial@gmail.com",
    direccion: { calle: "Calle 24 #10-77", ciudad: "Yopal", departamento: "Casanare" },
    // TODO(confirmar): días de atención.
    horario: "9:00 a. m. – 6:00 p. m.",
    mensaje_whatsapp: "Hola, TEAM ENERGY. Quiero solicitar una evaluación energética para mi proyecto.",
    descripcion:
      "Ingeniería solar fotovoltaica para empresas, fincas e industrias: diseño, suministro, instalación, puesta en marcha, legalización y almacenamiento BESS desde Yopal, Casanare.",
    titulo_buscadores: "Energía solar fotovoltaica para empresas, fincas e industrias",
    temas: [
      "Energía solar fotovoltaica",
      "Generación distribuida",
      "Almacenamiento de energía BESS",
      "Parques solares",
    ],
    // TODO(confirmar): usuario de TikTok.
    redes: [
      { red: "instagram", enlace: "https://instagram.com/teamenergysuramerica" },
      { red: "facebook", enlace: "https://www.facebook.com/profile.php?id=61579110181485" },
    ],
    cierre: { etiqueta: "Hablemos de energía", titulo: "Convierta su consumo en una inversión." },
  },

  pagina_inicio: {
    portada: {
      etiqueta: "Ingeniería solar desde Yopal, Casanare",
      lineas: ["Más control", "sobre la energía", "de su empresa."],
      texto:
        "Diseñamos, suministramos, instalamos y ponemos en marcha sistemas solares fotovoltaicos para empresas, fincas e industrias.",
      etapas: ["Ingeniería", "Suministro", "Instalación", "Puesta en marcha"],
      // No se atribuye a un proyecto: el video no indica cuál es.
      video: vid("hero"),
    },
    impacto: {
      titulo: "Energía que ya está generando en los Llanos.",
      texto:
        "Del diseño de 6 MWp a la puesta en marcha de 990 kW: ingeniería propia, de Casanare para Colombia.",
      principal: {
        proyecto: "gd1-tauramena",
        etiqueta: "Generador distribuido",
        foto: pic("tauramena-filas"),
      },
      portafolio: {
        titulo: "Proyectos en el portafolio",
        texto: "Hoteles, colegios, alcaldías, empresas y parques de generación distribuida.",
      },
      // TODO(confirmar, D5): la ficha de Maní dice 6.000 kW y aquí se muestra en MWp.
      secundario: { proyecto: "gd-bess-mani", unidad: "MWp", foto: pic("mani-completo") },
      // Dato de la empresa, diciembre de 2026.
      vida_util: {
        titulo: "Vida útil mínima de un sistema solar",
        anios: 25,
        texto: "Retorno de inversión en el corto plazo.",
      },
      clientes: { texto: "Empresas, fincas e industrias", foto: pic("obra-rural") },
      calculadora: "¿Cuánto podría ahorrar su empresa?",
    },
    calculadora: {
      etiqueta: "Calculadora de ahorro",
      titulo: "¿Cuánto podría ahorrar con energía solar?",
      texto:
        "Mueva los controles con el valor de su factura. Le mostramos el sistema sugerido, la generación y el ahorro estimado por día, mes o año.",
    },
    contexto: {
      titulo: "Panorama energético y oportunidad comercial",
      problema:
        "El costo de la energía eléctrica continúa en aumento y representa uno de los gastos operativos más significativos para las empresas.",
      respuesta:
        "La energía solar fotovoltaica permite tomar el control de ese costo y convertirlo en una inversión estratégica.",
      beneficios: [
        { titulo: "Costos predecibles", texto: "Estabilidad financiera frente a las tarifas eléctricas." },
        { titulo: "Independencia energética", texto: "Menor exposición a alzas, cortes y variaciones del mercado." },
        { titulo: "Sostenibilidad", texto: "Reducción de emisiones y contribución a los objetivos ambientales." },
        {
          titulo: "Rentabilidad comprobada",
          texto: "Retorno de inversión en el corto plazo y una vida útil mínima de 25\u00a0años.",
        },
      ],
      cifras: {
        titulo: "El contexto en Colombia",
        filas: [
          { valor: "−10\u00a0%", texto: "Reducción del consumo energético frente al escenario tendencial" },
          { valor: "1.688\u00a0PJ", texto: "Ahorro potencial de energía por medidas de eficiencia energética" },
          { valor: "87,22\u00a0MtCO₂", texto: "Emisiones evitadas, potencial acumulado de las medidas" },
          { valor: "−3,27\u00a0% al año", texto: "Reducción anual de la intensidad energética proyectada hacia 2030" },
        ],
        fuente_corta: "Fuente: UPME, proyecciones 2022–2030",
        fuente: "Cifras aproximadas con base en reportes y proyecciones UPME 2022–2030.",
      },
    },
    publicos: { etiqueta: "Para quién trabajamos", titulo: "Una solución para cada operación." },
    servicios: {
      titulo: "Soluciones integrales para su empresa",
      texto:
        "Diseñamos e implementamos soluciones fotovoltaicas adaptadas al consumo de su empresa, con foco en eficiencia, seguridad y resultados sostenibles.",
      lista: [
        {
          icono: "medidor",
          titulo: "Diagnóstico energético",
          texto: "Evaluamos su consumo y operación para detectar oportunidades.",
        },
        {
          icono: "regla",
          titulo: "Diseño e ingeniería",
          texto: "Desarrollamos el sistema según sus necesidades y objetivos.",
        },
        {
          icono: "paquete",
          titulo: "Suministro de equipos",
          texto: "Proveemos equipos confiables para una integración eficiente.",
        },
        {
          icono: "casco",
          titulo: "Instalación especializada",
          texto: "Ejecutamos el montaje con criterios técnicos y de seguridad.",
        },
        {
          icono: "rayo",
          titulo: "Puesta en marcha",
          texto: "Realizamos pruebas y validaciones para asegurar el correcto funcionamiento.",
        },
        {
          icono: "soporte",
          titulo: "Acompañamiento técnico",
          texto: "Brindamos soporte durante la operación y el desarrollo del sistema.",
        },
      ],
      otros: ["almacenamiento BESS", "parques solares", "legalización ante el operador de red"],
    },
    videos: {
      etiqueta: "En obra",
      titulo: "Así trabajamos en campo.",
      texto: "Montaje, puesta en marcha y sistemas en operación, grabados por nuestro equipo y desde el aire.",
      lista: [
        {
          video: vid("tauramena-vuelo"),
          titulo: "Vuelo sobre GD1 Tauramena",
          texto: "Generador distribuido de 990\u00a0kW en operación.",
        },
        {
          video: vid("tauramena-montaje"),
          titulo: "Montaje de la celda de transformación",
          texto: "Izaje con grúa durante la construcción.",
        },
        {
          video: vid("obra-cubiertas"),
          titulo: "Sistemas sobre cubiertas urbanas",
          texto: "Paneles instalados sobre cubiertas metálicas.",
        },
      ],
    },
    proceso: {
      titulo: "Un proceso claro, técnico y eficiente",
      texto:
        "Acompañamos a nuestros clientes desde la evaluación inicial hasta la entrega del sistema, manteniendo control y calidad en cada etapa.",
      frase:
        "Cada proyecto comienza con un análisis preciso y termina con una solución diseñada para generar ahorro, control y valor a largo plazo.",
      pasos: [
        { titulo: "Evaluación", texto: "Revisamos consumo, espacio e intención del proyecto." },
        { titulo: "Propuesta", texto: "Presentamos una solución técnica y económica." },
        { titulo: "Ingeniería", texto: "Definimos dimensionamiento, equipos y alcance." },
        { titulo: "Instalación", texto: "Ejecutamos el montaje del sistema fotovoltaico." },
        { titulo: "Pruebas", texto: "Verificamos funcionamiento, seguridad y desempeño." },
        { titulo: "Entrega", texto: "Dejamos una solución lista para operar y generar valor." },
        { titulo: "Legalización", texto: "Su proyecto, listo para funcionar." },
      ],
    },
    garantias: [
      { titulo: "Calidad garantizada", texto: "Equipos de alto rendimiento y estándar internacional." },
      { titulo: "Instalación profesional", texto: "Montaje seguro, ordenado y cumpliendo normativas." },
      {
        titulo: "Acompañamiento continuo",
        texto: "Soporte técnico y mantenimiento para el óptimo desempeño del sistema.",
      },
    ],
  },

  // Lo que incluye cada línea sale del alcance real de los proyectos.
  pagina_soluciones: {
    titulo: "Energía solar fotovoltaica para empresas, fincas e industrias",
    texto:
      "Diseñamos e implementamos sistemas solares a la medida, optimizando recursos y generando ahorro, eficiencia y sostenibilidad. Lo hacemos de punta a punta: desde el diagnóstico hasta la legalización.",
    lineas: [
      {
        ancla: "ingenieria",
        titulo: "Ingeniería fotovoltaica",
        texto:
          "Diseñamos sistemas fotovoltaicos según las necesidades del proyecto, desde la evaluación técnica hasta los planos de ingeniería.",
        incluye: [
          "Diagnóstico energético y estudio de cargas",
          "Diseño eléctrico y dimensionamiento",
          "Diseño del sistema de puesta a tierra (SPT)",
          "Sistema de protección contra descargas atmosféricas",
          "Memorias de cálculo y diagramas unifilares",
        ],
        tipos: ["diseno", "generacion-distribuida"],
      },
      {
        ancla: "suministro-instalacion",
        titulo: "Suministro e instalación",
        texto:
          "Suministramos equipos confiables y ejecutamos el montaje con criterios técnicos y de seguridad, con atención a cada etapa de la instalación.",
        incluye: [
          "Suministro de paneles, inversores y estructura",
          "Instalación especializada",
          "Pruebas y validaciones",
          "Puesta en marcha",
        ],
        tipos: ["on-grid"],
      },
      {
        ancla: "legalizacion-mantenimiento",
        titulo: "Legalización y mantenimiento",
        texto:
          "Acompañamos la legalización ante el operador de red y mantenemos los sistemas para una operación segura y confiable.",
        incluye: [
          "Trámites y radicación ante el operador de red",
          "Acompañamiento hasta la aprobación",
          "Mantenimiento preventivo y correctivo",
          "Soporte técnico durante la operación",
        ],
        tipos: ["on-grid", "generacion-distribuida"],
      },
      {
        ancla: "almacenamiento-parques",
        titulo: "Almacenamiento BESS y parques solares",
        texto:
          "Integramos almacenamiento con baterías y desarrollamos parques solares de generación distribuida para distintos requerimientos energéticos.",
        incluye: [
          "Sistemas híbridos con baterías de litio",
          "Almacenamiento BESS",
          "Análisis del terreno, la radiación solar y las necesidades energéticas",
          "Parques solares y generación distribuida a escala de MW",
        ],
        tipos: ["hibrido", "generacion-distribuida"],
      },
    ],
    titulo_publicos: "Para quién trabajamos",
    publicos: [
      {
        titulo: "Empresas",
        texto:
          "Convierta uno de sus gastos operativos más significativos en una inversión con costos predecibles.",
        puntos: [
          "Sistemas on grid sobre cubierta",
          "Legalización ante el operador de red",
          "Ejemplos: hoteles, colegios y comercio",
        ],
        foto: pic("obra-urbana"),
      },
      {
        titulo: "Fincas",
        texto: "Energía propia para la operación rural, con sistemas on grid o híbridos con respaldo en baterías.",
        puntos: [
          "Sistemas híbridos con baterías de litio",
          "Respaldo ante cortes del servicio",
          "Diseño según la carga real de la finca",
        ],
        foto: pic("obra-rural"),
      },
      {
        titulo: "Industrias",
        texto:
          "Sistemas de mayor escala y generación distribuida para reducir la exposición a alzas y variaciones del mercado.",
        puntos: [
          "Generación distribuida a escala de MW",
          "Almacenamiento BESS",
          "Ingeniería de detalle, SPT y protecciones",
        ],
        foto: pic("obra-planta"),
      },
    ],
    buscadores: {
      titulo: "Soluciones",
      descripcion:
        "Ingeniería fotovoltaica, suministro e instalación, legalización, mantenimiento, almacenamiento BESS y parques solares para empresas, fincas e industrias.",
    },
  },

  pagina_proyectos: {
    titulo: "Proyectos que generan confianza",
    texto:
      "Cada instalación es el reflejo de nuestro compromiso con la calidad, la seguridad y la eficiencia. Hemos trabajado en diferentes sectores, adaptando cada solución a las necesidades de cada cliente.",
    buscadores: {
      titulo: "Proyectos",
      descripcion:
        "Portafolio de proyectos solares fotovoltaicos de TEAM ENERGY SURAMÉRICA: generación distribuida, sistemas on grid, híbridos y diseño de ingeniería.",
    },
  },

  pagina_nosotros: {
    titulo: "Ingeniería solar hecha desde Casanare",
    texto:
      "TEAM ENERGY SURAMÉRICA S.A.S. es una empresa colombiana dedicada a ofrecer soluciones de energía solar fotovoltaica para empresas, fincas e industrias.",
    empresa:
      "Diseñamos e implementamos sistemas solares a la medida, optimizando recursos y generando ahorro, eficiencia y sostenibilidad para nuestros clientes. Acompañamos cada proyecto en todas sus etapas: diseño, suministro, construcción, puesta en marcha, legalización y mantenimiento.",
    proposito:
      "Trabajamos cada día con el propósito de impulsar el progreso sostenible a través de la energía solar.",
    mision:
      "Brindar soluciones integrales de energía mediante el conocimiento, la experiencia y la innovación en sistemas solares fotovoltaicos, permitiendo que personas y empresas generen ahorros sostenibles e impulsando la transformación energética global.",
    vision:
      "Consolidarnos como una empresa referente en el desarrollo, ejecución y operación de proyectos energéticos sostenibles, reconocida por su excelencia humana y técnica, y por su capacidad para generar valor económico para nuestros clientes.",
    valores: [
      { titulo: "Integridad", texto: "Actuamos con honestidad, transparencia y compromiso en cada proyecto." },
      { titulo: "Calidad", texto: "Trabajamos con altos estándares para garantizar soluciones confiables y duraderas." },
      { titulo: "Compromiso", texto: "Nos enfocamos en entender y superar las expectativas de nuestros clientes." },
      {
        titulo: "Innovación",
        texto: "Buscamos constantemente nuevas tecnologías y mejores prácticas para evolucionar.",
      },
      {
        titulo: "Responsabilidad",
        texto: "Promovemos el uso eficiente de la energía y el cuidado del medio ambiente.",
      },
    ],
    video: {
      video: vid("presentador"),
      titulo: "Conozca a TEAM ENERGY en obra",
      nota: "Video con sonido · 16 s",
    },
    foto_equipo: pic("equipo"),
    titulo_equipo: "El equipo detrás de cada proyecto",
    frase_equipo: "La ingeniería es nuestra profesión, hacer las cosas bien es nuestro compromiso.",
    // No hay perfiles todavía: cada persona debe autorizarlo.
    equipo: [],
    buscadores: {
      titulo: "Nosotros",
      descripcion:
        "TEAM ENERGY SURAMÉRICA S.A.S.: empresa colombiana de ingeniería solar fotovoltaica en Yopal, Casanare. Misión, visión y valores.",
    },
  },

  pagina_contacto: {
    titulo: "Solicite una evaluación energética",
    texto:
      "Cuéntenos sobre su proyecto solar y conversemos sobre cómo hacerlo realidad. Revisamos su consumo, el espacio disponible y la intención del proyecto. Si quiere, adjunte su factura de energía en PDF o foto para facilitar la evaluación inicial.",
    foto: pic("oficina"),
    pie_foto: "Nuestra oficina en Yopal, Casanare.",
    buscadores: {
      titulo: "Contacto",
      descripcion:
        "Solicite una evaluación energética para su empresa, finca o industria. TEAM ENERGY SURAMÉRICA, Calle 24 #10-77, Yopal, Casanare.",
    },
  },

  // Fuente: brochure 2026, página "Entidades con las que articulamos tus proyectos".
  // TODO(confirmar): permiso de uso de marcas de terceros en el sitio web.
  entidades: {
    titulo: "Entidades con las que articulamos sus proyectos",
    texto: "Operadores de red, el operador del mercado y las entidades de planeación y regulación del sector eléctrico.",
    lista: [
      logo("enerca", "ENERCA S.A. E.S.P."),
      logo("enel", "Enel (Codensa - Emgesa)"),
      logo("ebsa", "EBSA, Empresa de Energía de Boyacá S.A. E.S.P."),
      logo("emsa", "EMSA, Electrificadora del Meta S.A. E.S.P."),
      logo("epm", "EPM"),
      logo("xm", "XM"),
      logo("upme", "UPME, Unidad de Planeación Minero Energética"),
      logo("creg", "CREG"),
    ],
  },

  pagina_catalogo: {
    titulo: "Catálogo TESA",
    texto: "Soluciones de energía de TEAM ENERGY SURAMÉRICA. Conozca cada equipo y solicite su cotización.",
    ayuda: {
      titulo: "¿No sabe si este equipo le sirve?",
      texto: "Díganos qué quiere conectar, por cuánto tiempo y en qué lugar. Con esos datos podemos orientarle.",
      whatsapp: "Hola, TEAM ENERGY. Quiero saber si un equipo TESA sirve para lo que necesito conectar.",
    },
    buscadores: {
      titulo: "Catálogo TESA",
      descripcion:
        "Catálogo de soluciones de energía TESA, de TEAM ENERGY SURAMÉRICA. Conozca los equipos y solicite su cotización.",
    },
  },

  pagina_academia: {
    portada: {
      titulo: "Academia Team Energy",
      texto:
        "Aprenda sobre energía solar con nuestros artículos y videos, o pida información sobre cursos y capacitaciones.",
      buscadores: {
        titulo: "Academia Team Energy",
        descripcion:
          "Academia de TEAM ENERGY SURAMÉRICA: videos educativos, artículos técnicos, cursos y capacitaciones en energía solar.",
      },
    },
    articulos: {
      titulo: "Artículos técnicos",
      texto:
        "Entienda la energía solar antes de invertir en ella: cómo funciona, qué cambia en su factura y qué sistema necesita.",
      vacio: "Todavía no hay artículos publicados.",
      aviso:
        "Este contenido es educativo y general. La regulación puede cambiar y cada proyecto es distinto: confirme su caso con su comercializador de energía o con nuestro equipo.",
      buscadores: {
        titulo: "Artículos técnicos",
        descripcion:
          "Cómo funciona la energía solar, qué pasa con los excedentes y la factura, y cómo elegir un sistema. Artículos de TEAM ENERGY SURAMÉRICA.",
      },
    },
    videos: {
      titulo: "Videos educativos",
      texto: "Explicaciones en video para entender la energía solar.",
      vacio: "Todavía no hay videos publicados. Mientras tanto, puede leer los artículos técnicos.",
      buscadores: {
        titulo: "Videos educativos",
        descripcion: "Videos educativos sobre energía solar de TEAM ENERGY SURAMÉRICA.",
      },
    },
    cursos: {
      titulo: "Cursos y capacitaciones",
      texto: "Consulte los cursos disponibles o cuéntenos qué capacitación necesita.",
      vacio: "En este momento no hay cursos programados. Díganos qué tema le interesa.",
      preinscripcion: {
        titulo: "Preinscripción",
        texto:
          "Al enviar este formulario, usted solicita un cupo. Nuestro equipo le confirmará la disponibilidad, las condiciones y la forma de pago antes de que pague.",
        cerradas: "Las inscripciones de este curso están cerradas.",
      },
      solicitud: {
        titulo: "¿Busca una capacitación para usted o su equipo?",
        texto: "Díganos el tema y cuántas personas participarían. Revisaremos su solicitud y le contactaremos.",
      },
      buscadores: {
        titulo: "Cursos y capacitaciones",
        descripcion:
          "Cursos y capacitaciones en energía solar de TEAM ENERGY SURAMÉRICA. Preinscríbase o pida información.",
      },
    },
  },

  pagina_resultados: {
    titulo: "Resultados en la factura",
    texto: "Compare las facturas de energía de nuestros clientes antes y después de instalar su sistema solar.",
    enlace: "Ver resultados en la factura",
    metodo: {
      titulo: "Cómo hacemos la comparación",
      puntos: [
        "Comparamos períodos de la misma época del año, antes y después de encender el sistema.",
        "Mostramos promedios cada 30 días, porque los períodos de facturación no siempre duran lo mismo. La tabla incluye las cifras de cada factura.",
        "Los kWh son la energía que el cliente tomó de la red, no todo su consumo.",
        "El valor incluye solo el servicio de energía, sin aseo, alumbrado público, intereses de mora, financiaciones ni saldos anteriores.",
      ],
    },
    aviso:
      "Estos resultados corresponden a cada cliente y a los períodos indicados. También pueden influir los cambios en la tarifa, el clima y los hábitos de consumo. No garantizan el mismo resultado en otro proyecto.",
    buscadores: {
      titulo: "Resultados en la factura",
      descripcion:
        "Comparación de facturas de energía antes y después de instalar un sistema solar con TEAM ENERGY SURAMÉRICA.",
    },
  },

  // Sección nueva. No aparece en el sitio hasta publicar la primera noticia.
  pagina_noticias: {
    titulo: "Noticias",
    texto: "Novedades de TEAM ENERGY SURAMÉRICA.",
    buscadores: {
      titulo: "Noticias",
      descripcion: "Noticias y novedades de TEAM ENERGY SURAMÉRICA.",
    },
  },

  // Valores de referencia, visibles para el visitante.
  // TODO(confirmar): la empresa debe validar la tarifa, las horas solares y las emisiones.
  calculadora: {
    factura: 3_500_000,
    factura_min: 200_000,
    factura_max: 60_000_000,
    tarifa: 900,
    cobertura: 80,
    horas_sol: 4.5,
    lugar: "Casanare",
    rendimiento: 0.8,
    panel: 550,
    area: 5,
    emisiones: 0.126,
    fuente: "Valores de referencia sin una fuente confirmada. La empresa debe validarlos.",
    fecha_fuente: "2026-12-01",
    motivo: "Valores que ya usaba el sitio.",
  },
};
