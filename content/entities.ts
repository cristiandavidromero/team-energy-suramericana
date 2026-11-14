// Entidades con las que la empresa articula sus proyectos.
// Fuente: brochure 2026, página "Entidades con las que articulamos tus proyectos".
// Logos extraídos del brochure (assets/brand/entidades → public/brand/entidades).
// TODO(confirmar): permiso de uso de marcas de terceros en el sitio web.

import type { StaticImageData } from "next/image";

import creg from "@/public/brand/entidades/creg.png";
import ebsa from "@/public/brand/entidades/ebsa.png";
import emsa from "@/public/brand/entidades/emsa.png";
import enel from "@/public/brand/entidades/enel.png";
import enerca from "@/public/brand/entidades/enerca.png";
import epm from "@/public/brand/entidades/epm.png";
import upme from "@/public/brand/entidades/upme.png";
import xm from "@/public/brand/entidades/xm.png";

export type Entity = { name: string; logo: StaticImageData };

export const entitiesIntro = {
  title: "Entidades con las que articulamos sus proyectos",
  lead: "Operadores de red, el operador del mercado y las entidades de planeación y regulación del sector eléctrico.",
};

export const entities: Entity[] = [
  { name: "ENERCA S.A. E.S.P.", logo: enerca },
  { name: "Enel (Codensa - Emgesa)", logo: enel },
  { name: "EBSA, Empresa de Energía de Boyacá S.A. E.S.P.", logo: ebsa },
  { name: "EMSA, Electrificadora del Meta S.A. E.S.P.", logo: emsa },
  { name: "EPM", logo: epm },
  { name: "XM", logo: xm },
  { name: "UPME, Unidad de Planeación Minero Energética", logo: upme },
  { name: "CREG", logo: creg },
];
