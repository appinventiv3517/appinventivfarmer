/*
 * Packs a captured *.figma.json into small SVG files, so the Figma MCP server
 * can carry the data into the file: each file holds JSON in <text> layers,
 * which figma-builder.js reads back and turns into real layers.
 *
 *   node scripts/figma/pack-figma.cjs dist-figma/farm-manager.figma.json dist-figma/packed
 */
const fs = require('fs');
const path = require('path');
const [, , src, out] = process.argv;
const data = JSON.parse(fs.readFileSync(src, 'utf8'));
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'images'), { recursive: true });
// Image hashes, as returned by the uploads of out/images: { img000: '…' }.
const hashes = path.join(path.dirname(out), 'hashes.json');
const CHUNK = 90_000;

// SVG text collapses spaces and drops non-ASCII safely only when escaped.
const safe = (s) => s.replace(/[\u007f-\uffff~<>&]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')).replace(/ /g, '~');
function svg(texts) {
  const body = [];
  for (const [id, s] of texts) for (let i = 0; i * CHUNK < s.length; i++) body.push(`<text id="${id}.${i}" x="0" y="8" font-family="Inter" font-size="1">${s.slice(i * CHUNK, (i + 1) * CHUNK)}</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40">${body.join('')}</svg>`;
}
const r1 = (v) => (v == null ? undefined : Math.round(v * 100) / 100);
function pack(frames) {
  const table = [], idx = new Map();
  const ref = (v) => {
    if (v == null || (Array.isArray(v) && !v.length)) return undefined;
    const k = JSON.stringify(v);
    if (!idx.has(k)) { idx.set(k, table.length); table.push(v); }
    return idx.get(k);
  };
  const node = (n) => {
    const abs = n.positioning === 'ABSOLUTE';
    const o = { t: { FRAME: undefined, TEXT: 'T', SVG: 'S', SPACER: 'P' }[n.type], n: n.name, w: r1(n.width), h: r1(n.height) };
    if (abs) { o.a = 1; o.x = r1(n.x); o.y = r1(n.y); }
    if (n.opacity != null && n.opacity < 1) o.o = n.opacity;
    if (n.sizeH) o.fh = 1;
    if (n.sizeV) o.fv = 1;
    if (n.type === 'SVG') { o.s = ref(n.svg); return o; }
    if (n.type === 'SPACER') return o;
    if (n.type === 'TEXT') {
      o.c = n.characters;
      o.st = ref({ ...n.style, name: n.textStyle });
      if (n.ranges?.length) o.r = n.ranges.map((x) => [x.start, x.end, ref(x.style)]);
      if (n.align && n.align !== 'LEFT') o.al = n.align;
      o.ar = { WIDTH_AND_HEIGHT: 'W', HEIGHT: 'H', NONE: 'N' }[n.autoResize];
      if (n.truncate) o.tr = 1;
      o.e = ref(n.effects);
      return o;
    }
    o.f = ref(n.fills);
    o.k = n.strokes?.length ? ref({ p: n.strokes, a: n.strokeAlign, w: n.strokeWeights, d: n.dashPattern }) : undefined;
    o.r = n.radius?.some(Boolean) ? ref(n.radius) : undefined;
    o.e = ref(n.effects);
    if (n.clip) o.cl = 1;
    if (n.blendMode) o.b = n.blendMode;
    o.l = ref(n.layout);
    if (n.hugH) o.hh = 1;
    if (n.hugV) o.hv = 1;
    if (n.children?.length) o.i = n.children.map(node);
    return o;
  };
  const list = frames.map(node);
  return { table, list };
}
const index = [];
for (const pg of data.pages) {
  const no = pg.name.slice(0, 2);
  const { table, list } = pack(pg.frames);
  const texts = [['table', safe(JSON.stringify(table))], ...list.map((f, i) => [`f${i}`, safe(JSON.stringify(f))])];
  fs.writeFileSync(path.join(out, `s${no}.svg`), svg(texts));
  index.push({ no, name: pg.name, frames: list.map((f) => ({ name: f.n, h: f.h })) });
}
fs.writeFileSync(path.join(out, 'code.svg'), svg([['code', safe(JSON.stringify(fs.readFileSync(path.join(__dirname, 'figma-builder.js'), 'utf8')))], ['hash', safe(fs.existsSync(hashes) ? fs.readFileSync(hashes, 'utf8') : '{}')], ['index', safe(JSON.stringify(index.map((x) => [x.name, x.frames.length])))]]));
for (const [k, v] of Object.entries(data.images)) fs.writeFileSync(path.join(out, 'images', k + (v.mime === 'image/png' ? '.png' : '.jpg')), Buffer.from(v.base64, 'base64'));
fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify(index));
for (const f of fs.readdirSync(out).filter((x) => x.endsWith('.svg'))) console.log(f, (fs.statSync(path.join(out, f)).size / 1e6).toFixed(2) + ' MB');
console.log(index.reduce((a, x) => a + x.frames.length, 0), 'screens');
