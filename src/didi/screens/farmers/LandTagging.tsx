import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Crosshair, Footprints, LocateFixed, MapPin, Minus, Navigation, PenLine, Plus, Save, Sprout, Trash2, Undo2, X } from 'lucide-react';
import { BackButton } from '@/d3/ui/BackButton';
import { useToast } from '@/d3/ui/Toast';
import { useStatusTone } from '@/lib/statusTone';
import { Screen } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { EmptyState, StatusTag } from '../../ui/Blocks';
import { didi, useLands } from '../../store';
import { farmerById, type FarmerLand } from '../../data/farmers';
import { LAND_STATUS_LABEL, LAND_STATUS_TONE, landStatus, polygonAcres } from '../../data/lands';
import { useNav } from '../../nav';
import { GPS_ACCURACY_M, M_PER_UNIT, NEAR_M, START, WORLD, landCenter, landPolygon, metres, scenery, toLandUnits, toLatLng } from './landMap';
import s from './LandTagging.module.css';

type Pt = [number, number];
type Cam = { x: number; y: number; z: number };

function tween(from: Cam, to: Cam, set: (c: Cam) => void, ms = 650) {
  const t0 = performance.now();
  const ease = (t: number) => 1 - Math.pow(1 - t, 3);
  const step = (now: number) => {
    const k = ease(Math.min(1, (now - t0) / ms));
    set({ x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k, z: from.z + (to.z - from.z) * k });
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/**
 * Land geo-tagging, as in the Kisani Urjaa design: an aerial map with the
 * farmer's lands, GPS accuracy, Go to land, and a card per land. Tag location
 * pins the land where you stand; Draw land boundary lets you tap its corners.
 * Both need you within 10 m of the land.
 */
export default function LandTagging() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const f = farmerById(id);
  const lands = useLands(f);
  const nav = useNav();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  useStatusTone('light');
  const scene = useMemo(scenery, []);

  const initial = Math.max(0, lands.findIndex((l) => l.id === params.get('land')));
  const [sel, setSel] = useState(initial);
  const [me, setMe] = useState<Pt>(START);
  const [cam, setCam] = useState<Cam>(() => ({ x: landCenter(initial)[0], y: landCenter(initial)[1] + 60, z: 1 }));
  const [size, setSize] = useState({ w: 390, h: 700 });
  const [far, setFar] = useState<number | null>(null);
  const [draw, setDraw] = useState<Pt[] | null>(null);
  const [busy, setBusy] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; cam: Cam; moved: boolean } | null>(null);

  useLayoutEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const programmatic = useRef(false);
  const settle = useRef<ReturnType<typeof setTimeout>>();
  /** Centre a land's card in the rail. */
  const showCard = (i: number, smooth = true) => {
    const el = rail.current;
    const card = el?.children[i] as HTMLElement | undefined;
    if (!el || !card) return;
    programmatic.current = true;
    el.scrollTo({ left: card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' });
    setTimeout(() => (programmatic.current = false), smooth ? 500 : 60);
  };
  // Keep the chosen land's card in view, also when the rail comes back after drawing.
  useEffect(() => {
    requestAnimationFrame(() => showCard(sel, false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draw === null]);

  if (!f)
    return (
      <Screen title="Land geo tagging" backTo="/farmers">
        <EmptyState animation="search" title="Farmer not found" action={<Button to="/farmers">Back to farmers</Button>} />
      </Screen>
    );
  if (!lands.length)
    return (
      <Screen title="Land geo tagging" backTo={`/farmers/${f.id}`}>
        <EmptyState animation="pin" title="No land registered" body="Add the farmer’s land first, then come back to tag it." action={<Button to={`/farmers/${f.id}`}>Back to farmer</Button>} />
      </Screen>
    );

  /** Back to where the Didi came from (farmer overview or Land & crops), as on every other screen. */
  const goBack = () => (location.key !== 'default' ? navigate(-1) : nav(`/farmers/${f.id}?tab=land`, { replace: true }));
  const land = lands[sel];
  const center = landCenter(sel);
  const distance = metres(me, center);
  const near = distance <= NEAR_M;
  const vw = size.w / cam.z;
  const vh = size.h / cam.z;
  const viewBox = `${cam.x - vw / 2} ${cam.y - vh / 2} ${vw} ${vh}`;
  const base = lands.find((l) => l.geo)?.geo ?? { lat: 20.5312, lng: 76.1824 };
  const drawAcres = draw && draw.length >= 3 ? polygonAcres(draw.map(([x, y]) => [x * M_PER_UNIT, y * M_PER_UNIT])) : 0;

  const fly = (p: Pt, z = Math.max(cam.z, 1.6)) => tween(cam, { x: p[0], y: p[1] + 40 / z, z }, setCam);
  const choose = (i: number) => {
    if (i === sel || draw) return;
    setSel(i);
    setFar(null);
  };
  const goToLand = () => (fly(center, 2), setFar(null));
  const locate = () => fly(me);
  const needNear = () => {
    if (near) return true;
    setFar(distance);
    return false;
  };
  const walk = () => {
    const from = me;
    const to: Pt = [center[0] - 4, center[1] + 6];
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / 900);
      setMe([from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k]);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    setFar(null);
    fly(center, 2);
    toast({ message: `Demo: you’re now at ${land.name}`, tone: 'info' });
  };
  const tagLocation = () => {
    if (!needNear()) return;
    didi.tagLand(f.id, land.id, { ...toLatLng(me, base), shape: [] });
    toast({ message: `${land.name} geo-tagged`, tone: 'success' });
  };
  const startDraw = () => {
    if (!needNear()) return;
    fly(center, 2.2);
    setDraw([]);
  };
  const save = async () => {
    if (!draw || draw.length < 3) return;
    setBusy(true);
    await new Promise((r) => setTimeout(r, 700));
    const shape = draw.map((p) => toLandUnits(p, sel));
    didi.tagLand(f.id, land.id, { ...toLatLng(center, base), shape, drawnAcres: +drawAcres.toFixed(2) });
    setBusy(false);
    setDraw(null);
    toast({ message: `${land.name} geo-fenced · ${drawAcres.toFixed(2)} acres drawn`, tone: 'success' });
  };

  const toWorld = (cx: number, cy: number): Pt => {
    const r = svgRef.current!.getBoundingClientRect();
    return [cam.x - vw / 2 + ((cx - r.left) / r.width) * vw, cam.y - vh / 2 + ((cy - r.top) / r.height) * vh];
  };
  const down = (e: RPointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, cam, moved: false };
  };
  const move = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 6) return;
    d.moved = true;
    setCam({ ...d.cam, x: clamp(d.cam.x - dx / d.cam.z), y: clamp(d.cam.y - dy / d.cam.z) });
  };
  const up = (e: RPointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.moved || !draw) return;
    setDraw([...draw, toWorld(e.clientX, e.clientY)]);
  };
  const zoom = (k: number) => setCam((c) => ({ ...c, z: Math.min(3.5, Math.max(0.5, c.z * k)) }));
  /** After a swipe settles, the card nearest the middle becomes the chosen land. */
  const onRail = () => {
    if (programmatic.current || draw) return;
    clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      const el = rail.current;
      if (!el) return;
      const mid = el.scrollLeft + el.clientWidth / 2;
      let best = 0;
      [...el.children].forEach((c, i) => {
        const h = c as HTMLElement;
        const b = el.children[best] as HTMLElement;
        if (Math.abs(h.offsetLeft + h.offsetWidth / 2 - mid) < Math.abs(b.offsetLeft + b.offsetWidth / 2 - mid)) best = i;
      });
      if (best !== sel) choose(best);
    }, 140);
  };

  return (
    <div className={s.root}>
      <div ref={mapRef} className={`${s.map} ${draw ? s.drawing : ''}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => (drag.current = null)}>
        <svg ref={svgRef} viewBox={viewBox} className={s.svg} role="img" aria-label={`Map of ${f.name}’s land. ${land.name} is ${distance} metres away.`}>
          <rect x={-WORLD} y={-WORLD} width={WORLD * 3} height={WORLD * 3} fill="#6c7647" />
          {scene.fields.map((p, i) => (
            <path key={i} d={p.d} fill={p.fill} stroke="rgba(52,44,26,0.35)" strokeWidth="1.2" />
          ))}
          <path d="M-40 760 C 160 700, 260 820, 420 780 S 760 640, 1040 700" fill="none" stroke="#3f6672" strokeWidth="22" strokeLinecap="round" opacity="0.9" />
          <path d="M-40 760 C 160 700, 260 820, 420 780 S 760 640, 1040 700" fill="none" stroke="#5e8b96" strokeWidth="10" strokeLinecap="round" />
          <path d="M120 -20 L 180 300 L 150 1020 M 0 470 L 1020 520 M 520 -20 L 560 1020" fill="none" stroke="#d6c39b" strokeWidth="7" strokeLinecap="round" />
          {scene.houses.map((h, i) => (
            <rect key={i} x={h.x} y={h.y} width={h.w} height={h.h} fill={h.fill} transform={`rotate(${h.a} ${h.x} ${h.y})`} stroke="rgba(0,0,0,0.15)" strokeWidth="0.6" />
          ))}
          {scene.trees.map((t, i) => (
            <circle key={i} cx={t.x} cy={t.y} r={t.r} fill="#3d4f2a" opacity="0.85" />
          ))}

          {lands.map((l, i) => {
            const st = landStatus(l);
            const c = landCenter(i);
            const on = i === sel;
            const poly = landPolygon(l, i);
            return (
              <g key={l.id} onClick={() => !draw && (choose(i), showCard(i))} className={s.land}>
                {st === 'fenced' ? (
                  <polygon points={poly.map((p) => p.join(',')).join(' ')} fill="rgba(120,200,110,0.28)" stroke={on ? '#fff' : '#d9f5c9'} strokeWidth={on ? 3.5 : 2.5} strokeLinejoin="round" />
                ) : (
                  <polygon points={poly.map((p) => p.join(',')).join(' ')} fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.6" strokeDasharray="6 5" />
                )}
                <g transform={`translate(${c[0]} ${c[1]}) scale(${(on ? 1.25 : 1) / cam.z})`}>
                  <path d="M0 0 C -10 -14, -14 -20, -14 -28 A 14 14 0 1 1 14 -28 C 14 -20, 10 -14, 0 0Z" fill={st === 'fenced' ? '#3d8b3a' : st === 'tagged' ? '#2f6fb0' : '#c46a2a'} stroke="#fff" strokeWidth="2.5" />
                  <circle cy="-28" r="5.5" fill="#fff" />
                </g>
                {on && !draw && (
                  <g transform={`translate(${c[0]} ${c[1] - 40 / cam.z}) scale(${1 / cam.z})`}>
                    <rect x="-56" y="-46" width="112" height="38" rx="10" fill="#fffdf8" stroke="rgba(0,0,0,0.12)" />
                    <text y="-30" textAnchor="middle" className={s.bubbleTitle}>
                      {l.name}
                    </text>
                    <text y="-15" textAnchor="middle" className={s.bubbleSub}>
                      {f.village}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {draw && (
            <g>
              {draw.length >= 3 && <polygon points={draw.map((p) => p.join(',')).join(' ')} fill="rgba(255,214,120,0.32)" stroke="none" />}
              <polyline points={draw.map((p) => p.join(',')).join(' ')} fill="none" stroke="#ffd67a" strokeWidth={3 / cam.z} strokeLinejoin="round" />
              {draw.length >= 3 && <line x1={draw[draw.length - 1][0]} y1={draw[draw.length - 1][1]} x2={draw[0][0]} y2={draw[0][1]} stroke="#ffd67a" strokeWidth={2 / cam.z} strokeDasharray={`${6 / cam.z} ${5 / cam.z}`} />}
              {draw.map((p, i) => (
                <circle key={i} cx={p[0]} cy={p[1]} r={6 / cam.z} fill={i === 0 ? '#ffd67a' : '#fff'} stroke="#8a5a12" strokeWidth={2 / cam.z} />
              ))}
            </g>
          )}

          <g transform={`translate(${me[0]} ${me[1]})`}>
            <circle r={GPS_ACCURACY_M / M_PER_UNIT} fill="rgba(66,133,244,0.16)" stroke="rgba(66,133,244,0.45)" strokeWidth={1 / cam.z} />
            <circle r={8 / cam.z} fill="#4285f4" stroke="#fff" strokeWidth={3 / cam.z} />
          </g>
        </svg>
      </div>

      <header className={s.top}>
        <div className={s.bar}>
          <BackButton tone="surface" className={s.back} onClick={() => (draw ? setDraw(null) : goBack())} close={!!draw} />
          <span className={s.titles}>
            <strong>{draw ? 'Draw land boundary' : 'Land geo tagging'}</strong>
            <small>{draw ? `${land.name} · tap each corner in order` : f.name}</small>
          </span>
        </div>
        <span className={s.gps}>
          <Crosshair aria-hidden /> GPS accuracy ±{GPS_ACCURACY_M} m
        </span>
        <AnimatePresence>
          {far !== null && (
            <motion.div className={s.alert} role="alert" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
              <AlertTriangle aria-hidden />
              <span>
                <strong>Move closer to the land</strong>
                You must be within {NEAR_M} m of the land to geo-tag or geo-fence it. You are {far.toLocaleString('en-IN')} m away.
                <span className={s.alertActions}>
                  <button type="button" onClick={goToLand}>
                    <Navigation aria-hidden /> Show on map
                  </button>
                  <button type="button" onClick={walk}>
                    <Footprints aria-hidden /> Demo: walk there
                  </button>
                </span>
              </span>
              <button type="button" className={s.alertClose} onClick={() => setFar(null)} aria-label="Dismiss">
                <X aria-hidden />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <div className={s.tools}>
        <button type="button" onClick={() => zoom(1.4)} aria-label="Zoom in">
          <Plus aria-hidden />
        </button>
        <button type="button" onClick={() => zoom(1 / 1.4)} aria-label="Zoom out">
          <Minus aria-hidden />
        </button>
        <button type="button" onClick={locate} aria-label="Show my location">
          <LocateFixed aria-hidden />
        </button>
      </div>

      <div className={s.bottom}>
        {draw ? (
          <motion.div className={s.drawPanel} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
            <div className={s.drawTop}>
              <span>
                <strong>{draw.length < 3 ? `Tap ${3 - draw.length} more ${3 - draw.length === 1 ? 'corner' : 'corners'}` : `${drawAcres.toFixed(2)} acres`}</strong>
                <small>
                  {draw.length} {draw.length === 1 ? 'point' : 'points'} · entered by farmer: {land.areaAcres} acres
                </small>
              </span>
              <span className={s.drawBtns}>
                <button type="button" onClick={() => setDraw(draw.slice(0, -1))} disabled={!draw.length} aria-label="Undo last point">
                  <Undo2 aria-hidden />
                </button>
                <button type="button" onClick={() => setDraw([])} disabled={!draw.length} aria-label="Clear all points">
                  <Trash2 aria-hidden />
                </button>
              </span>
            </div>
            <p className={s.drawHint}>Tap the land’s corners on the map, going round its edge. Drag to move the map. The first point is yellow.</p>
            <Button size="lg" block icon={<Save aria-hidden />} onClick={save} disabled={draw.length < 3} loading={busy}>
              Save boundary
            </Button>
          </motion.div>
        ) : (
          <>
            <button type="button" className={s.goTo} onClick={goToLand}>
              <MapPin aria-hidden /> Go to land
            </button>
            <div ref={rail} className={s.rail} onScroll={onRail}>
              {lands.map((l, i) => (
                <LandSlide key={l.id} l={l} on={i === sel} village={f.village} onPick={() => (choose(i), showCard(i))} onDraw={startDraw} onTag={tagLocation} distance={i === sel ? distance : undefined} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const clamp = (n: number) => Math.min(WORLD, Math.max(0, n));

function LandSlide({ l, on, village, onPick, onDraw, onTag, distance }: { l: FarmerLand; on: boolean; village: string; onPick: () => void; onDraw: () => void; onTag: () => void; distance?: number }) {
  const st = landStatus(l);
  return (
    <article className={`${s.slide} ${on ? s.slideOn : ''}`} onClick={onPick} aria-current={on}>
      <div className={s.slideTop}>
        <span className={s.slideIcon} aria-hidden>
          <Sprout />
        </span>
        <span className={s.slideText}>
          <strong>{l.name}</strong>
          <small>Land ID: {l.surveyNo}</small>
        </span>
        <StatusTag tone={LAND_STATUS_TONE[st]}>{LAND_STATUS_LABEL[st]}</StatusTag>
      </div>
      <p className={s.slideMeta}>
        <MapPin aria-hidden /> {village} · {l.crop ? l.crop.name : 'No crop'}
      </p>
      <p className={s.slideMeta}>Entered by farmer: {l.areaAcres} acres{distance !== undefined ? ` · ${distance.toLocaleString('en-IN')} m from you` : ''}</p>
      {on && (
        <div className={s.slideActions} onClick={(e) => e.stopPropagation()}>
          {st === 'none' && (
            <Button size="sm" variant="secondary" onClick={onTag} aria-label="Geo-tag the location where you stand">
              Geo-tag
            </Button>
          )}
          <Button size="sm" block icon={<PenLine aria-hidden />} onClick={onDraw}>
            {st === 'fenced' ? 'Redraw boundary' : st === 'none' ? 'Draw boundary' : 'Draw land boundary'}
          </Button>
        </div>
      )}
    </article>
  );
}
