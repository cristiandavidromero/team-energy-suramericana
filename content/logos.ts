// Logos de entidades en public/brand/entidades, extraídos del brochure 2026.
// Tienen fondo transparente: el sitio los muestra en blanco.

const logo = (name: string, width: number) => ({ src: `/brand/entidades/${name}.png`, width, height: 160 });

export const logos = {
  creg: logo("creg", 387),
  ebsa: logo("ebsa", 368),
  emsa: logo("emsa", 453),
  enel: logo("enel", 330),
  enerca: logo("enerca", 653),
  epm: logo("epm", 354),
  upme: logo("upme", 421),
  xm: logo("xm", 385),
};

export type LogoId = keyof typeof logos;
