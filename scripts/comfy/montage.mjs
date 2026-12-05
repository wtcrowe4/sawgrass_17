// montage.mjs -- side-by-side comparison image for PR screenshots.
// Usage: node scripts/comfy/montage.mjs left.png right.png out.png [leftLabel rightLabel]
// Uses the sharp that ships with Next.js.
import sharp from "sharp";

const [, , leftPath, rightPath, outPath, leftLabel = "before", rightLabel = "after"] =
  process.argv;
if (!outPath) {
  console.error("usage: montage.mjs left right out [leftLabel rightLabel]");
  process.exit(1);
}

const H = 720;
const label = (text) =>
  Buffer.from(
    `<svg width="300" height="44"><rect width="300" height="44" rx="6" fill="rgba(0,0,0,0.65)"/>` +
      `<text x="16" y="30" font-family="monospace" font-size="22" fill="#fff">${text}</text></svg>`
  );

async function panel(path, text) {
  const img = sharp(path).resize({ height: H });
  const buf = await img.toBuffer();
  return sharp(buf)
    .composite([{ input: label(text), top: 12, left: 12 }])
    .toBuffer();
}

const [l, r] = await Promise.all([panel(leftPath, leftLabel), panel(rightPath, rightLabel)]);
const lm = await sharp(l).metadata();
const rm = await sharp(r).metadata();

await sharp({
  create: {
    width: lm.width + rm.width + 8,
    height: H,
    channels: 3,
    background: { r: 10, g: 10, b: 10 },
  },
})
  .composite([
    { input: l, top: 0, left: 0 },
    { input: r, top: 0, left: lm.width + 8 },
  ])
  .png()
  .toFile(outPath);
console.log("wrote", outPath);
