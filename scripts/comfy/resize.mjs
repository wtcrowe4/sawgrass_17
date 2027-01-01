// Trim transparent borders + resize + encode webp for billboard cutouts.
// Uses the sharp that ships with Next.js -- no extra dependency.
// Usage: node scripts/comfy/resize.mjs in.png out.webp [maxDim]
import sharp from "sharp";

const [, , src, dst, maxDimArg] = process.argv;
if (!src || !dst) {
  console.error("usage: node resize.mjs in.png out.webp [maxDim]");
  process.exit(1);
}
const maxDim = Number(maxDimArg ?? 1024);

const img = sharp(src).trim();
const meta = await img.toBuffer({ resolveWithObject: true });
const { width, height } = meta.info;
const scale = Math.min(1, maxDim / Math.max(width, height));
await sharp(meta.data)
  .resize(Math.round(width * scale), Math.round(height * scale))
  .webp({ quality: 88, alphaQuality: 90 })
  .toFile(dst);
const out = await sharp(dst).metadata();
console.log(`${dst}: ${out.width}x${out.height}`);
