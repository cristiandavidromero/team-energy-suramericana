// Genera las variantes del logo a partir de assets/brand/logo-original.jpg.
// Uso: node scripts/brand-assets.mjs
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const src = path.join(root, "assets/brand/logo-original.jpg");
const outPublic = path.join(root, "public/brand");
const outApp = path.join(root, "app");

// Región del emblema (casco + círculo + rayo) en el original de 1024×1024.
const MARK_REGION = { left: 196, top: 56, width: 600, height: 574 };

/** Quita el fondo blanco y descontamina el color de los bordes. */
async function removeWhite(input) {
  const { data, info } = await sharp(input)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const LOW = 8; // distancia al blanco bajo la cual el píxel es fondo
  const HIGH = 60; // distancia a partir de la cual el píxel es opaco

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const dist = 255 - Math.min(r, g, b);
    let a = (dist - LOW) / (HIGH - LOW);
    a = Math.max(0, Math.min(1, a));

    if (a === 0) {
      data[i + 3] = 0;
      continue;
    }
    if (a < 1) {
      // Color sin la mezcla con blanco: c = (obs - (1 - a) * 255) / a
      data[i] = clamp((r - (1 - a) * 255) / a);
      data[i + 1] = clamp((g - (1 - a) * 255) / a);
      data[i + 2] = clamp((b - (1 - a) * 255) / a);
    }
    data[i + 3] = Math.round(a * 255);
  }

  return sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  });
}

const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));

async function main() {
  // 1. Logo completo transparente (base para recortar el emblema)
  const full = await (await removeWhite(src)).png().toBuffer();

  // 2. Emblema (sin texto) transparente
  const markRaw = await sharp(full).extract(MARK_REGION).png().toBuffer();
  const markBuf = await sharp(markRaw).trim({ threshold: 1 }).png().toBuffer();

  await sharp(markBuf)
    .resize({ height: 256, fit: "inside" })
    .png({ compressionLevel: 9 })
    .toFile(path.join(outPublic, "logo-mark.png"));

  // 3. Íconos de la app (cuadrados, emblema centrado)
  const square = async (size, padRatio, background) => {
    const inner = Math.round(size * (1 - padRatio * 2));
    const mark = await sharp(markBuf)
      .resize(inner, inner, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .toBuffer();
    return sharp({
      create: { width: size, height: size, channels: 4, background },
    })
      .composite([{ input: mark, gravity: "center" }])
      .png({ compressionLevel: 9 });
  };

  const transparent = { r: 0, g: 0, b: 0, alpha: 0 };
  const paper = { r: 238, g: 241, b: 245, alpha: 1 };

  // Íconos livianos: paleta reducida (el emblema tiene pocos colores).
  const small = { compressionLevel: 9, palette: true, quality: 85, effort: 10 };
  await (await square(192, 0.04, transparent)).png(small).toFile(path.join(outApp, "icon.png"));
  await (await square(180, 0.1, paper)).png(small).toFile(path.join(outApp, "apple-icon.png"));

  console.log("Variantes del logo generadas.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
