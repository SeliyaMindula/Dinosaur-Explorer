/* eslint-disable no-console */
/**
 * Makes web-sized WebP copies of the dinosaur images.
 *
 *   npm run images
 *
 * For every file in public/images/ it writes public/images/opt/<name>-480.webp
 * (cards) and <name>-1200.webp (profiles and headers), never upscaling, and
 * records what exists in src/data/imageVariants.json. The originals are never
 * changed and stay the fallback, so an image added without running this
 * script still works (it just isn't optimised).
 *
 * Run it after adding or replacing an image in public/images/.
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'public/images');
const OUT = path.join(SRC, 'opt');
const MANIFEST = path.join(ROOT, 'src/data/imageVariants.json');
const WIDTHS = [480, 1200];

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const manifest = {};
  const files = fs.readdirSync(SRC).filter((f) => /\.(jpe?g|png|webp)$/i.test(f) && fs.statSync(path.join(SRC, f)).isFile());
  let before = 0;
  let after = 0;
  for (const file of files.sort()) {
    const input = path.join(SRC, file);
    const { width, height } = await sharp(input).metadata();
    const base = file.replace(/\.[^.]+$/, '');
    const widths = WIDTHS.filter((w) => w < width);
    if (!widths.length || widths[widths.length - 1] !== Math.min(width, WIDTHS[WIDTHS.length - 1])) widths.push(Math.min(width, WIDTHS[WIDTHS.length - 1]));
    const unique = [...new Set(widths)].sort((a, b) => a - b);
    for (const w of unique) {
      const out = path.join(OUT, `${base}-${w}.webp`);
      if (!fs.existsSync(out) || fs.statSync(out).mtimeMs < fs.statSync(input).mtimeMs) {
        await sharp(input).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 78, effort: 5 }).toFile(out);
      }
    }
    before += fs.statSync(input).size;
    after += fs.statSync(path.join(OUT, `${base}-${unique[0]}.webp`)).size;
    manifest[file] = { width, height, widths: unique };
  }
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`optimize-images: ${files.length} images. Originals ${(before / 1048576).toFixed(1)} MB, card-size WebP ${(after / 1048576).toFixed(1)} MB.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
