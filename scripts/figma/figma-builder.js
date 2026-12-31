/*
 * Runs inside Figma (through the MCP server's use_figma). Builds screens from
 * the data that pack-figma.cjs wrote: every container is an Auto Layout frame
 * with fill/hug sizing, and text, colours and shadows link to the file's own
 * local styles. Returns { section, screens }.
 *
 * The SVG import drops CSS rotation and stroke-dashoffset, so after a build:
 * turn the chevrons of expanded items up, and redraw progress rings under 100%.
 */
const PJS = { 100: 'ExtraLight', 200: 'ExtraLight', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold', 900: 'ExtraBold' };
const SCRIPTS = [[/[\u0900-\u097f]+/g, 'Noto Sans Devanagari'], [/[\u0a00-\u0a7f]+/g, 'Anek Gurmukhi'], [/[\u0a80-\u0aff]+/g, 'Noto Sans Gujarati'], [/[\u0b00-\u0b7f]+/g, 'Anek Odia'], [/[\u0c00-\u0c7f]+/g, 'Noto Sans Telugu']];
const decode = (stage, id) => {
  const parts = stage.children.filter((c) => c.name.startsWith(id + '.')).sort((a, b) => a.name.split('.')[1] - b.name.split('.')[1]);
  if (!parts.length) throw new Error('No data: ' + id);
  return JSON.parse(parts.map((p) => p.characters).join('').replace(/~/g, ' '));
};
const rgb = (c) => ({ r: Math.min(1, c.r), g: Math.min(1, c.g), b: Math.min(1, c.b) });
const fonts = new Map();
async function font(family, weight) {
  const key = family + weight;
  if (!fonts.has(key)) {
    const tries = /Plus Jakarta/i.test(family) ? [{ family: 'Plus Jakarta Sans', style: PJS[Math.round(weight / 100) * 100] || 'Regular' }] : [{ family, style: weight >= 600 ? 'Bold' : 'Regular' }, { family, style: 'Regular' }];
    let got = null;
    for (const f of tries) { try { await figma.loadFontAsync(f); got = f; break; } catch (e) {} }
    fonts.set(key, got);
  }
  return fonts.get(key);
}
const paintStyles = new Map(), textStyles = new Map(), effectStyles = [];
async function styles() {
  for (const s of await figma.getLocalPaintStylesAsync()) if (!paintStyles.has(s.name)) paintStyles.set(s.name, s.id);
  for (const s of await figma.getLocalTextStylesAsync()) {
    if (!textStyles.has(s.name)) textStyles.set(s.name, []);
    textStyles.get(s.name).push({ id: s.id, ls: s.letterSpacing.unit === 'PIXELS' ? s.letterSpacing.value : (s.letterSpacing.value * s.fontSize) / 100, font: s.fontName });
    await figma.loadFontAsync(s.fontName);
  }
  for (const s of await figma.getLocalEffectStylesAsync()) effectStyles.push({ id: s.id, key: effKey(s.effects) });
}
const effKey = (list) => JSON.stringify(list.map((e) => [e.type, e.offset ? [e.offset.x, e.offset.y] : 0, Math.round(e.radius * 10), e.spread || 0, e.color ? [e.color.r, e.color.g, e.color.b, e.color.a].map((v) => Math.round(v * 100)) : 0]));

function linear(deg) {
  const rad = ((deg - 90) * Math.PI) / 180, c = Math.cos(rad), s = Math.sin(rad);
  return [[c, s, 0.5 - c * 0.5 - s * 0.5], [-s, c, 0.5 + s * 0.5 - c * 0.5]];
}
let HASH = {};
function paint(f) {
  if (f.type === 'SOLID') return { type: 'SOLID', color: rgb(f.color), opacity: f.color.a };
  if (f.type === 'IMAGE') {
    if (!HASH[f.ref]) return { type: 'SOLID', color: { r: 0.92, g: 0.87, b: 0.82 } };
    const p = { type: 'IMAGE', imageHash: HASH[f.ref], scaleMode: f.scaleMode === 'CROP' && f.transform ? 'CROP' : f.scaleMode === 'FIT' ? 'FIT' : 'FILL' };
    if (p.scaleMode === 'CROP') p.imageTransform = f.transform;
    if (f.filters) p.filters = f.filters;
    return p;
  }
  let t;
  if (f.type === 'GRADIENT_LINEAR') t = linear(f.angle);
  else {
    const [cx, cy] = f.center, rx = Math.max(0.001, f.radius[0]), ry = Math.max(0.001, f.radius[1]);
    t = [[1 / (2 * rx), 0, 0.5 - cx / (2 * rx)], [0, 1 / (2 * ry), 0.5 - cy / (2 * ry)]];
  }
  return { type: f.type, gradientTransform: t, gradientStops: solidEnds(f.stops).map((s) => ({ position: s.position, color: { r: s.color.r, g: s.color.g, b: s.color.b, a: s.color.a } })) };
}
/** CSS fades to 'transparent' without going grey: give clear stops their neighbour's colour. */
function solidEnds(stops) {
  return stops.map((s, i) => {
    if (s.color.a > 0) return s;
    const near = stops.slice(0, i).reverse().find((x) => x.color.a > 0) || stops.slice(i).find((x) => x.color.a > 0);
    return near ? { position: s.position, color: { ...near.color, a: 0 } } : s;
  });
}
const effect = (e) => (/BLUR/.test(e.type) ? { type: e.type, blurType: 'NORMAL', radius: e.radius, visible: true } : { type: e.type, color: { r: e.color.r, g: e.color.g, b: e.color.b, a: e.color.a }, offset: { x: e.x, y: e.y }, radius: Math.max(0, e.blur), spread: e.spread || 0, visible: true, blendMode: 'NORMAL' });
async function effects(node, list) {
  const fx = list.map(effect);
  node.effects = fx;
  const st = effectStyles.find((s) => s.key === effKey(fx));
  if (st) await node.setEffectStyleIdAsync(st.id);
}

let T = [], stats, pairs = [];
async function text(n) {
  const st = T[n.st];
  const t = figma.createText();
  const f = (await font(st.fontFamily, st.fontWeight)) || (await font('Plus Jakarta Sans', st.fontWeight));
  t.fontName = f;
  t.characters = n.c || ' ';
  const linked = st.name && textStyles.get(st.name);
  const best = linked && [...linked].sort((a, b) => Math.abs(a.ls - (st.letterSpacing || 0)) - Math.abs(b.ls - (st.letterSpacing || 0)))[0];
  if (best && Math.abs(best.ls - (st.letterSpacing || 0)) < 0.12 && best.font.style === f.style) {
    await t.setTextStyleIdAsync(best.id);
    stats.styled++;
  } else {
    t.fontSize = Math.max(1, st.fontSize);
    t.lineHeight = st.lineHeight ? { unit: 'PIXELS', value: st.lineHeight } : { unit: 'AUTO' };
    t.letterSpacing = { unit: 'PIXELS', value: st.letterSpacing || 0 };
    if (st.textCase && st.textCase !== 'ORIGINAL') t.textCase = st.textCase;
  }
  if (st.decoration && st.decoration !== 'NONE') t.textDecoration = st.decoration;
  t.fills = st.color ? [{ type: 'SOLID', color: rgb(st.color), opacity: st.color.a }] : [];
  if (st.colorStyle && paintStyles.has(st.colorStyle)) await t.setFillStyleIdAsync(paintStyles.get(st.colorStyle));
  if (n.al) t.textAlignHorizontal = n.al;
  for (const [a, b, i] of n.r || []) {
    const rs = T[i];
    t.setRangeFontName(a, b, (await font(rs.fontFamily, rs.fontWeight)) || f);
    t.setRangeFontSize(a, b, rs.fontSize);
    if (rs.color) t.setRangeFills(a, b, [{ type: 'SOLID', color: rgb(rs.color), opacity: rs.color.a }]);
    if ((rs.decoration || 'NONE') !== (st.decoration || 'NONE')) t.setRangeTextDecoration(a, b, rs.decoration || 'NONE');
    if ((rs.textCase || 'ORIGINAL') !== (st.textCase || 'ORIGINAL')) t.setRangeTextCase(a, b, rs.textCase || 'ORIGINAL');
  }
  for (const [re, fam] of SCRIPTS) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(t.characters))) {
      const sf = await font(fam, st.fontWeight);
      if (!sf) break;
      t.setRangeFontName(m.index, m.index + m[0].length, sf);
    }
  }
  if (n.e != null) await effects(t, T[n.e]);
  return t;
}

async function build(n, parent) {
  let node;
  if (n.t === 'T') node = await text(n);
  else if (n.t === 'S') node = figma.createNodeFromSvg(T[n.s]);
  else node = figma.createFrame();
  parent.appendChild(node);
  node.name = n.n || (n.t === 'P' ? 'spacer' : 'frame');
  const auto = 'layoutMode' in parent && parent.layoutMode !== 'NONE';
  if (n.a && auto) node.layoutPositioning = 'ABSOLUTE';
  if (n.o != null) node.opacity = n.o;
  const w = Math.max(0.01, n.w), h = Math.max(0.01, n.h);
  if (n.t === 'T') {
    if (n.ar === 'W' && !n.tr) node.textAutoResize = 'WIDTH_AND_HEIGHT';
    else {
      // resize() turns auto-height off, so set the width first: wrapped text then grows with its content.
      node.resize(Math.max(1, w), Math.max(1, h));
      node.textAutoResize = n.ar === 'N' ? 'NONE' : 'HEIGHT';
    }
    if (n.tr) node.textTruncation = 'ENDING';
  } else node.resize(w, h);
  if (n.a || !auto) { node.x = n.x || 0; node.y = n.y || 0; }
  if (n.t === 'P') node.fills = [];
  if (!n.t) {
    const fills = n.f != null ? T[n.f] : [];
    node.fills = fills.map(paint);
    if (fills.length === 1 && fills[0].style && paintStyles.has(fills[0].style)) await node.setFillStyleIdAsync(paintStyles.get(fills[0].style));
    if (n.k != null) {
      const k = T[n.k];
      node.strokes = k.p.map(paint);
      node.strokeAlign = k.a || 'INSIDE';
      const [a, b, c, d] = k.w || [1, 1, 1, 1];
      if (a === b && b === c && c === d) node.strokeWeight = a;
      else { node.strokeTopWeight = a; node.strokeRightWeight = b; node.strokeBottomWeight = c; node.strokeLeftWeight = d; }
      if (k.d) node.dashPattern = k.d;
      if (k.p.length === 1 && k.p[0].style && paintStyles.has(k.p[0].style)) await node.setStrokeStyleIdAsync(paintStyles.get(k.p[0].style));
    }
    if (n.r != null) {
      const [a, b, c, d] = T[n.r];
      if (a === b && b === c && c === d) node.cornerRadius = a;
      else { node.topLeftRadius = a; node.topRightRadius = b; node.bottomRightRadius = c; node.bottomLeftRadius = d; }
    }
    if (n.e != null) await effects(node, T[n.e]);
    if (n.b) { try { node.blendMode = n.b; } catch (e) {} }
    node.clipsContent = !!n.cl;
    const L = n.l != null ? T[n.l] : { mode: 'VERTICAL', spacing: 0, padding: [0, 0, 0, 0], primary: 'MIN', counter: 'MIN' };
    node.layoutMode = L.mode === 'HORIZONTAL' ? 'HORIZONTAL' : 'VERTICAL';
    node.primaryAxisSizingMode = 'FIXED';
    node.counterAxisSizingMode = 'FIXED';
    node.itemSpacing = Math.max(0, L.primary === 'SPACE_BETWEEN' ? 0 : L.spacing || 0);
    const [pt, pr, pb, pl] = L.padding || [0, 0, 0, 0];
    node.paddingTop = Math.max(0, pt); node.paddingRight = Math.max(0, pr); node.paddingBottom = Math.max(0, pb); node.paddingLeft = Math.max(0, pl);
    node.primaryAxisAlignItems = L.primary || 'MIN';
    node.counterAxisAlignItems = L.counter || 'MIN';
    // Borders sit inside the box and never push the content, as in CSS border-box captures.
    node.strokesIncludedInLayout = false;
    node.resize(w, h);
    for (const c of n.i || []) await build(c, node);
    if (n.hh) node.layoutSizingHorizontal = 'HUG';
    if (n.hv) node.layoutSizingVertical = 'HUG';
  }
  if (auto && !n.a) {
    if (n.fh) node.layoutSizingHorizontal = 'FILL';
    if (n.fv) node.layoutSizingVertical = 'FILL';
  }
  stats.nodes++;
  pairs.push([node, n]);
  if (n.t === 'T' && n.ar !== 'N' && Math.abs(node.height - n.h) > 6) stats.wraps.push([node.id, (n.c || '').slice(0, 40), Math.round(n.h), Math.round(node.height), Math.round(n.w)]);
  return node;
}

const GRID = { gapX: 80, padX: 120, padTop: 200, padBottom: 120, rowGap: 160, perRow: 14 };
/** Builds screens [from, to) of one section into it, creating the section the first time. */
async function run({ stage, code, title, page, sectionId, from, to, y }) {
  HASH = decode(code, 'hash');
  stats = { nodes: 0, styled: 0, wraps: [], off: 0, pinned: 0, worst: [] };
  await styles();
  T = decode(stage, 'table');
  let section = sectionId && (await figma.getNodeByIdAsync(sectionId));
  if (!section) {
    section = figma.createSection();
    page.appendChild(section);
    section.name = title;
    section.x = 0;
    section.y = y;
    section.fills = [{ type: 'SOLID', color: { r: 0.2666666805744171, g: 0.2666666805744171, b: 0.2666666805744171 } }];
  }
  const screens = [];
  const no = title.slice(0, 2);
  for (let i = from; i < to; i++) {
    const n = decode(stage, 'f' + i);
    const node = await build(n, section);
    node.name = `${no}.${String(i + 1).padStart(2, '0')} ${n.n}`;
    node.x = GRID.padX + (i % GRID.perRow) * (393 + GRID.gapX);
    node.y = GRID.padTop + Math.floor(i / GRID.perRow) * 4000;
    screens.push([node.id, node.name]);
    // Every layer against its size on screen, parents first. Where filling or hugging gives another size, the layer keeps its real one.
    for (let pass = 0; pass < 2; pass++) for (const [p, m] of [...pairs].reverse()) {
      if (p.type === 'TEXT') continue;
      const dw = Math.abs(p.width - m.w) > 1.5, dh = Math.abs(p.height - m.h) > 1.5;
      if (!dw && !dh) continue;
      const inAuto = p.parent.layoutMode && p.parent.layoutMode !== 'NONE' && p.layoutPositioning !== 'ABSOLUTE';
      const h0 = p.layoutSizingHorizontal, v0 = p.layoutSizingVertical;
      p.resize(dw ? Math.max(0.01, m.w) : p.width, dh ? Math.max(0.01, m.h) : p.height);
      if (!dw && (h0 === 'HUG' || (h0 === 'FILL' && inAuto))) p.layoutSizingHorizontal = h0;
      if (!dh && (v0 === 'HUG' || (v0 === 'FILL' && inAuto))) p.layoutSizingVertical = v0;
      stats.pinned++;
    }
    const off = pairs.filter(([p, m]) => p.type !== 'TEXT' && (Math.abs(p.width - m.w) > 2 || Math.abs(p.height - m.h) > 2));
    stats.off += off.length;
    if (off.length) stats.worst.push([i + 1, off.length, ...off.slice(0, 3).map(([p, m]) => [p.id, p.name.slice(0, 20), Math.round(p.width - m.w), Math.round(p.height - m.h)])]);
    pairs = [];
  }
  return { section: section.id, screens, stats };
}
/** Section title, screen count, and rows packed to their tallest screen. */
async function finish({ sectionId, title, y, head }) {
  const section = await figma.getNodeByIdAsync(sectionId);
  const frames = section.children.filter((c) => c.type === 'FRAME').sort((a, b) => a.name.localeCompare(b.name));
  let top = GRID.padTop, right = 0;
  for (let r = 0; r * GRID.perRow < frames.length; r++) {
    const row = frames.slice(r * GRID.perRow, (r + 1) * GRID.perRow);
    row.forEach((f, i) => { f.x = GRID.padX + i * (393 + GRID.gapX); f.y = top; right = Math.max(right, f.x + f.width); });
    top += Math.max(...row.map((f) => f.height)) + GRID.rowGap;
  }
  const out = [];
  if (!section.children.some((c) => c.type === 'TEXT')) for (const [k, s] of [[0, title], [1, `${frames.length} screens · in flow order, left to right`]]) {
    const src = await figma.getNodeByIdAsync(head[k]);
    const t = src.clone();
    section.appendChild(t);
    await figma.loadFontAsync(t.fontName);
    t.characters = s;
    t.x = GRID.padX;
    t.y = k ? 116 : 64;
    // Light on the dark section, so the title can be read.
    t.fills = [{ type: 'SOLID', color: { r: 0.984, g: 0.969, b: 0.945 }, opacity: k ? 0.8 : 1 }];
    out.push(t.id);
  }
  section.y = y;
  section.resizeWithoutConstraints(Math.max(1600, right + GRID.padX), top - GRID.rowGap + GRID.padBottom);
  return { section: section.id, w: section.width, h: section.height, frames: frames.length, titles: out };
}
return { run, finish };
