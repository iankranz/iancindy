/**
 * Resizes a folder of photos into WebP frames for the PhotoCycle component.
 *
 * Usage: node scripts/optimize-photo-cycle.js <source folder> <output name>
 *   e.g. node scripts/optimize-photo-cycle.js ~/Pictures/"xmas 2026" holiday2026
 *
 * Writes public/images/optimized/<output name>/<photo>-<width>.webp, plus a
 * <photo>-portrait.webp crop for phones, where the full photo would mostly be
 * cut off.
 * Subfolders are skipped, and the originals are only read, never copied into
 * the repo. sharp drops EXIF (camera, date, location) from the output.
 */

const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

// Keep in sync with WIDTHS in src/app/components/PhotoCycle.tsx
const WIDTHS = [1200, 2000];
// Full-height crop. centerX is the point to crop around, as a fraction of width.
const PORTRAIT = { width: 1120, height: 1600, centerX: 0.515 };
const QUALITY = 60;

async function main() {
  const [sourceDir, outputName] = process.argv.slice(2);
  if (!sourceDir || !outputName) {
    console.error('Usage: node scripts/optimize-photo-cycle.js <source folder> <output name>');
    process.exit(1);
  }

  const outputDir = path.join(__dirname, '../public/images/optimized', outputName);
  fs.mkdirSync(outputDir, { recursive: true });

  const files = fs.readdirSync(sourceDir).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort();
  const totals = Object.fromEntries([...WIDTHS, 'portrait'].map((name) => [name, 0]));
  let totalBefore = 0;

  for (const file of files) {
    const input = path.join(sourceDir, file);
    totalBefore += fs.statSync(input).size;
    for (const width of WIDTHS) {
      const output = path.join(outputDir, `${path.parse(file).name}-${width}.webp`);
      const { size } = await sharp(input)
        .rotate() // apply EXIF orientation before it is stripped
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: QUALITY, effort: 6 })
        .toFile(output);
      totals[width] += size;
    }

    // Bake in EXIF orientation first so the crop is measured on the upright photo
    const { data, info } = await sharp(input).rotate().png({ compressionLevel: 1 }).toBuffer({ resolveWithObject: true });
    const cropWidth = Math.min(
      info.width,
      Math.round((info.height * PORTRAIT.width) / PORTRAIT.height)
    );
    const left = Math.round(info.width * PORTRAIT.centerX - cropWidth / 2);
    const { size } = await sharp(data)
      .extract({
        left: Math.max(0, Math.min(left, info.width - cropWidth)),
        top: 0,
        width: cropWidth,
        height: info.height,
      })
      .resize(PORTRAIT.width, PORTRAIT.height)
      .webp({ quality: QUALITY, effort: 6 })
      .toFile(path.join(outputDir, `${path.parse(file).name}-portrait.webp`));
    totals.portrait += size;
  }

  const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  console.log(`${files.length} photos, ${mb(totalBefore)} originally`);
  for (const [name, size] of Object.entries(totals)) console.log(`  ${name}: ${mb(size)}`);
  console.log(`\nFrames:\n${files.map((f) => `  '${path.parse(f).name}',`).join('\n')}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
