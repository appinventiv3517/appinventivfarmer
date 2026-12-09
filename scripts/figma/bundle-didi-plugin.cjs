/*
 * Packs the Kisani Partner Figma plugin with its data:
 *   node scripts/figma/bundle-didi-plugin.cjs [json] → dist-figma/kisani-partner-figma-plugin/ and .zip
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../..');
const SRC = path.join(ROOT, 'figma-plugin-didi');
const json = process.argv[2] || path.join(ROOT, 'dist-figma/kisani-partner.figma.json');
const OUT = path.join(ROOT, 'dist-figma/kisani-partner-figma-plugin');
const data = fs.readFileSync(json, 'utf8');
JSON.parse(data); // must be valid
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const f of ['manifest.json', 'code.js', 'README.md']) fs.copyFileSync(path.join(SRC, f), path.join(OUT, f));
// "</" would end the script tag early; "<\/" is the same JSON string.
const ui = fs.readFileSync(path.join(SRC, 'ui.template.html'), 'utf8').replace('__DATA__', () => data.replace(/<\//g, '<\\/'));
fs.writeFileSync(path.join(OUT, 'ui.html'), ui);
const zip = OUT + '.zip';
fs.rmSync(zip, { force: true });
execFileSync('zip', ['-qr', zip, '.'], { cwd: OUT });
console.log(`${OUT}\n${zip} (${(fs.statSync(zip).size / 1e6).toFixed(1)} MB)`);
