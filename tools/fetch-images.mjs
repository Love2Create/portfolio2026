// Copies every image the site still loads from Squarespace into the images/
// folder, points tools/content.json at the local copies, and rebuilds the pages.
//
// Run this ONCE on your own computer, BEFORE you cancel Squarespace:
//   node tools/fetch-images.mjs
// Then commit the images/ folder and the updated pages.
//
// Safe to run again: images already downloaded are skipped, and failed ones are retried.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contentPath = path.join(ROOT, 'tools/content.json');
const outDir = path.join(ROOT, 'images');
let text = fs.readFileSync(contentPath, 'utf8');
const urls = [...new Set(text.match(/https:\/\/images\.squarespace-cdn\.com\/[^"]+/g) ?? [])];

if (urls.length === 0) {
  console.log('No Squarespace images left in content.json. Nothing to download.');
  process.exit(0);
}

fs.mkdirSync(outDir, { recursive: true });

// ".../1599185308331-4APM.../My+File%23_01.jpg" -> "1599185308331-my-file-01.jpg".
// The numeric upload id keeps names unique.
function localName(url) {
  const parts = new URL(url).pathname.split('/');
  let original = parts.at(-1).replace(/\+/g, ' ');
  try { original = decodeURIComponent(decodeURIComponent(original)); } catch {}
  const ext = (path.extname(original) || '.jpg').toLowerCase();
  const base = path.basename(original, path.extname(original)).toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'image';
  return `${parts.at(-2).split('-')[0]}-${base}${ext}`;
}

let ok = 0, failed = 0;
for (const url of urls) {
  const file = localName(url);
  const dest = path.join(outDir, file);
  try {
    if (!fs.existsSync(dest)) {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
    }
    text = text.split(`"${url}"`).join(`"images/${file}"`);
    ok++;
    console.log(`✓ images/${file}`);
  } catch (err) {
    failed++;
    console.log(`✗ ${url} (${err.message})`);
  }
}

fs.writeFileSync(contentPath, text);
console.log(`\n${ok} images saved to images/, ${failed} failed.${failed ? ' Run this again to retry them.' : ''}\n`);
execFileSync(process.execPath, [path.join(ROOT, 'tools/build.mjs')], { stdio: 'inherit' });
