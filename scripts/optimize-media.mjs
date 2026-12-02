// Optimiza las fotos y videos seleccionados en scripts/media-manifest.mjs.
// Uso: npm run media   (MEDIA_SOURCE=<ruta> para cambiar la carpeta de origen)
//
// - Fotos: WebP calidad 80, máximo 2400 px, orientación aplicada y sin metadatos (EXIF/GPS).
// - Videos: H.264 MP4 sin audio con +faststart, versión 1080p y 720p, más un póster WebP.
// - Genera content/media.generated.ts con dimensiones y blurDataURL.
// La carpeta de origen solo se lee.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import ffmpeg from "ffmpeg-static";
import sharp from "sharp";

import { images, videos } from "./media-manifest.mjs";

const root = path.resolve(import.meta.dirname, "..");
const source =
  process.env.MEDIA_SOURCE ??
  "C:/Users/Usuario/Desktop/recursosTeamEnergy/extraido/18. Material fotografico";
const outDir = path.join(root, "public/media");
const force = process.argv.includes("--force");

if (!fs.existsSync(source)) {
  console.error(`No existe la carpeta de origen: ${source}`);
  process.exit(1);
}

const result = { images: {}, videos: {} };

// Firma de configuración por archivo de salida: si cambia el origen o los
// parámetros, el archivo se regenera aunque ya exista.
const cachePath = path.join(outDir, ".media-cache.json");
const cache = fs.existsSync(cachePath) ? JSON.parse(fs.readFileSync(cachePath, "utf8")) : {};
const stale = (output, signature) =>
  force || !fs.existsSync(output) || cache[path.relative(outDir, output)] !== signature;
const remember = (output, signature) => {
  cache[path.relative(outDir, output)] = signature;
};

for (const img of images) {
  // `local`: el origen está dentro del proyecto (p. ej. assets/brochure).
  const input = path.join(img.local ? root : source, img.src);
  const output = path.join(outDir, img.out);
  fs.mkdirSync(path.dirname(output), { recursive: true });

  // `crop` es undefined en casi todas las fotos: no cambia su firma.
  const imgSignature = JSON.stringify({ src: img.src, maxWidth: img.maxWidth ?? 2400, q: 80, crop: img.crop });
  if (stale(output, imgSignature)) {
    const oriented = sharp(input).rotate();
    await (img.crop ? oriented.extract(img.crop) : oriented)
      .resize({ width: img.maxWidth ?? 2400, withoutEnlargement: true })
      .webp({ quality: 80, effort: 5 })
      .toFile(output);
    remember(output, imgSignature);
  }

  const meta = await sharp(output).metadata();
  const blur = await sharp(output).resize(16).webp({ quality: 40 }).toBuffer();
  result.images[img.id] = {
    src: `/media/${img.out}`,
    width: meta.width,
    height: meta.height,
    alt: img.alt,
    blurDataURL: `data:image/webp;base64,${blur.toString("base64")}`,
  };
  console.log(`foto  ${img.out}  ${meta.width}×${meta.height}  ${kb(output)}`);
}

// HDR (HLG/PQ) a SDR BT.709, para clips de cámara grabados en HDR.
const TONEMAP =
  "zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv";

for (const vid of videos) {
  // Uno o varios clips (se concatenan en orden).
  const clips = (vid.srcs ?? [{ src: vid.src, start: vid.start, duration: vid.duration }]).map((c) => ({
    ...c,
    input: path.join(source, c.src),
  }));
  const heights = vid.heights ?? [1080, 720];
  const base = path.join(outDir, vid.out);
  fs.mkdirSync(path.dirname(base), { recursive: true });

  const crfFor = { 1080: 31, 720: 27, ...vid.crf };
  for (const height of heights) {
    const output = `${base}-${height}.mp4`;
    const vSignature = JSON.stringify({ clips: vid.srcs ?? [vid.src, vid.start, vid.duration], height, audio: !!vid.audio, hdr: !!vid.hdr, crf: crfFor[height] });
    if (!stale(output, vSignature)) continue;

    const inputs = clips.flatMap((c) => [
      ...(c.start !== undefined ? ["-ss", String(c.start)] : []),
      ...(c.duration !== undefined ? ["-t", String(c.duration)] : []),
      "-i", c.input,
    ]);
    const vf = (i) =>
      `[${i}:v]${vid.hdr ? TONEMAP + "," : ""}scale=-2:${height}:flags=lanczos,setsar=1,fps=30,format=yuv420p[v${i}]`;
    const af = (i) => `[${i}:a]aresample=48000,aformat=channel_layouts=stereo[a${i}]`;
    const parts = clips.map((_, i) => vf(i) + (vid.audio ? ";" + af(i) : ""));
    const joinInputs = clips.map((_, i) => `[v${i}]${vid.audio ? `[a${i}]` : ""}`).join("");
    const graph = `${parts.join(";")};${joinInputs}concat=n=${clips.length}:v=1:a=${vid.audio ? 1 : 0}[v]${vid.audio ? "[a]" : ""}`;

    run([
      "-y", ...inputs,
      "-filter_complex", graph, "-map", "[v]",
      ...(vid.audio ? ["-map", "[a]", "-c:a", "aac", "-b:a", "128k"] : ["-an"]),
      "-c:v", "libx264", "-preset", "slow", "-crf", String(crfFor[height]), "-profile:v", "high",
      "-movflags", "+faststart", "-map_metadata", "-1", output,
    ]);
    remember(output, vSignature);
  }

  const first = clips[0];
  const posterAt = (first.start ?? 0) + (vid.posterAt ?? 0);
  const posterOut = `${base}-poster.webp`;
  const pSignature = JSON.stringify({ src: first.src, at: posterAt, hdr: !!vid.hdr });
  if (stale(posterOut, pSignature)) {
    const tmp = path.join(os.tmpdir(), `poster-${vid.id}.png`);
    run(["-y", "-ss", String(posterAt), "-i", first.input, ...(vid.hdr ? ["-vf", TONEMAP + ",format=rgb24"] : []), "-frames:v", "1", tmp]);
    await sharp(tmp).resize({ width: 1920, withoutEnlargement: true }).webp({ quality: 78 }).toFile(posterOut);
    fs.rmSync(tmp, { force: true });
    remember(posterOut, pSignature);
  }
  const meta = await sharp(posterOut).metadata();
  const blur = await sharp(posterOut).resize(16).webp({ quality: 40 }).toBuffer();
  const rel = `/media/${vid.out}`;
  const top = Math.max(...heights);
  const low = Math.min(...heights);
  result.videos[vid.id] = {
    src1080: `${rel}-${top}.mp4`,
    src720: `${rel}-${low}.mp4`,
    poster: `${rel}-poster.webp`,
    width: meta.width,
    height: meta.height,
    hasAudio: !!vid.audio,
    blurDataURL: `data:image/webp;base64,${blur.toString("base64")}`,
  };
  console.log(`video ${vid.out}  ${heights.map((h) => `${h}: ${kb(`${base}-${h}.mp4`)}`).join("  ")}  póster: ${kb(posterOut)}`);
}

const ts = `// Archivo generado por scripts/optimize-media.mjs. No editar a mano.

export const mediaImages = ${JSON.stringify(result.images, null, 2)} as const;

export const mediaVideos = ${JSON.stringify(result.videos, null, 2)} as const;
`;
fs.writeFileSync(path.join(root, "content/media.generated.ts"), ts);
fs.writeFileSync(cachePath, JSON.stringify(cache, null, 2));
console.log("Listo: content/media.generated.ts");

function run(args) {
  execFileSync(ffmpeg, ["-hide_banner", "-loglevel", "error", ...args], { stdio: "inherit" });
}

function kb(file) {
  return `${Math.round(fs.statSync(file).size / 1024)} KB`;
}
