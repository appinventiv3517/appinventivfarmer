/*
 * Design QA over the Figma JSON: overlapping text, text outside its screen,
 * unexpected wrapping, low-contrast text, and unusual shadows or blurs.
 *   node scripts/figma/qa.cjs dist-figma/kisani-urjaa-ver3.figma.json
 */
const fs = require('fs');
const data = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const lum = (c) => { const f = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mix = (top, bottom) => { const a = top.a ?? 1; return { r: top.r * a + bottom.r * (1 - a), g: top.g * a + bottom.g * (1 - a), b: top.b * a + bottom.b * (1 - a), a: 1 }; };
const report = {};
let order = 0;
const add = (screen, kind, msg) => ((report[screen] ??= []).push(`${kind}: ${msg}`));

function walk(screen, frameW, frameH, n, ox, oy, bg, onImage, texts, clipRect, photos) {
  const x = ox + (n.x || 0), y = oy + (n.y || 0);
  let here = bg, img = onImage;
  for (const f of n.fills || []) {
    if (f.visible === false) continue;
    if (f.type === 'SOLID' && (f.color.a ?? 1) * (f.opacity ?? 1) > 0.5) { here = mix({ ...f.color, a: (f.color.a ?? 1) * (f.opacity ?? 1) }, here); img = false; photos.push({ l: x, t: y, r: x + n.width, b: y + n.height, solid: here, o: order++ }); }
    if (f.type === 'IMAGE' || f.type.startsWith('GRADIENT')) { img = true; photos.push({ l: x, t: y, r: x + n.width, b: y + n.height, o: order++ }); }
  }
  const clip = n.clip ? { l: x, t: y, r: x + n.width, b: y + n.height } : clipRect;
  for (const e of n.effects || []) {
    if (e.type === 'DROP_SHADOW' && (e.blur > 64 || (e.color?.a ?? 0) > 0.45)) add(screen, 'shadow', `${n.name}: blur ${e.blur}, alpha ${(e.color?.a ?? 0).toFixed(2)}`);
    if (e.type === 'LAYER_BLUR') add(screen, 'blur', `${n.name}: layer blur ${e.radius}`);
  }
  if (n.type === 'TEXT' && n.characters && n.characters.trim()) {
    const r = { l: x, t: y, r: x + n.width, b: y + n.height, n };
    // visible part only (inside clipping ancestors)
    if (clip && (r.r <= clip.l || r.l >= clip.r || r.b <= clip.t || r.t >= clip.b)) return;
    // painted over a photo or gradient (an earlier sibling layer), not just inside one
    // Whatever was painted last under the text's centre is its background (photo, gradient or solid shape).
    const cx = (r.l + r.r) / 2, cy = (r.t + r.b) / 2;
    const under = [...photos].reverse().find((p) => cx > p.l && cx < p.r && cy > p.t && cy < p.b);
    if (under) { if (under.solid) { here = under.solid; img = false; } else img = true; }
    const disabled = (n.opacity ?? 1) < 1 || /disabled/i.test(n.name);
    texts.push({ ...r, onImage: img, o: order++ });
    if (x < -1 || x + n.width > frameW + 1) add(screen, 'outside', `"${n.characters.slice(0, 40)}" spans x ${Math.round(x)}–${Math.round(x + n.width)}`);
    const lh = n.style.lineHeight || n.style.fontSize * 1.25;
    const lines = Math.round(n.height / lh);
    const words = n.characters.trim().split(/\s+/);
    if (lines >= 2 && !/^\d+$/.test(n.characters.trim()) && words.length <= 2 && n.characters.length <= 16 && !/\n/.test(n.characters)) add(screen, 'wrap', `"${n.characters}" breaks onto ${lines} lines (width ${n.width})`);
    if (!img && !disabled && n.style.color) {
      const c = contrast(mix(n.style.color, here), here);
      const big = n.style.fontSize >= 18 || (n.style.fontSize >= 14 && n.style.fontWeight >= 700);
      if (c < (big ? 3 : 4.5) && !/placeholder/i.test(n.name)) add(screen, 'contrast', `"${n.characters.slice(0, 30)}" ${c.toFixed(2)}:1`);
    }
    return;
  }
  for (const c of n.children || []) walk(screen, frameW, frameH, c, x, y, here, img, texts, clip, photos);
}

let screens = 0;
for (const pg of data.pages) for (const sec of pg.sections || [{ frames: pg.frames }]) for (const f of sec.frames) {
  screens++;
  const name = `${pg.name} / ${sec.name} / ${f.name}`;
  const texts = [];
  const layers = [];
  walk(name, f.width, f.height, { ...f, x: 0, y: 0 }, 0, 0, { r: 1, g: 1, b: 1, a: 1 }, false, texts, null, layers);
  for (const t of texts) {
    const cx = (t.l + t.r) / 2, cy = (t.t + t.b) / 2;
    t.hidden = layers.some((p) => p.o > t.o && cx > p.l && cx < p.r && cy > p.t && cy < p.b && (p.r - p.l) * (p.b - p.t) < f.width * f.height * 0.98);
  }
  // Text covered by a layer painted after it (a sheet, a dialog, a sticky bar) is not visible.
  const photos = [];
  const collect = (n, ox, oy) => { const x = ox + (n.x || 0), y = oy + (n.y || 0); for (const fl of n.fills || []) if (fl.visible !== false && ((fl.type === 'SOLID' && (fl.color.a ?? 1) * (fl.opacity ?? 1) > 0.9) || fl.type === 'IMAGE')) photos.push({ l: x, t: y, r: x + n.width, b: y + n.height, o: n.__o }); for (const c of n.children || []) collect(c, x, y); };
  const seen = texts.filter((t) => !t.hidden);
  for (let i = 0; i < seen.length; i++) for (let j = i + 1; j < seen.length; j++) {
    const a = seen[i], b = seen[j];
    const w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
    if (w > 2 && h > 3) {
      const area = Math.min((a.r - a.l) * (a.b - a.t), (b.r - b.l) * (b.b - b.t));
      if ((w * h) / area > 0.25) add(name, 'overlap', `"${a.n.characters.slice(0, 24)}" × "${b.n.characters.slice(0, 24)}"`);
    }
  }
}
const kinds = {};
for (const list of Object.values(report)) for (const l of list) kinds[l.split(':')[0]] = (kinds[l.split(':')[0]] || 0) + 1;
console.log(`${screens} screens checked; issues by kind:`, kinds);
for (const [s, list] of Object.entries(report)) { console.log('\n' + s); for (const l of [...new Set(list)].slice(0, 12)) console.log('  ' + l); }
