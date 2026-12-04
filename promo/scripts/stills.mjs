// Renders stills of a composition at given frames, bundling once.
//   node scripts/stills.mjs Promo16x9 out/stills 30 60 160 ...
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';

const [id = 'Promo16x9', outDir = 'out/stills', ...frames] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const composition = await selectComposition({ serveUrl, id });
for (const f of frames.map(Number)) {
  const output = path.join(outDir, `${id}-${String(f).padStart(4, '0')}.png`);
  await renderStill({ serveUrl, composition, frame: f, output, imageFormat: 'png' });
  console.log(output);
}
