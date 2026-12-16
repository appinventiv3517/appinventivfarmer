import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CameraOff, ScanLine, X } from 'lucide-react';
import { useToast } from '@/d3/ui/Toast';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { qrMatrix, qrPath } from '../../lib/qr';
import { FARMERS } from '../../data/farmers';
import { FM_PROFILE, MANAGED_DIDIS } from '../../data/fm';
import { useNav } from '../../nav';
import s from './Fm.module.css';

/** What a Kisani Urjaa QR code holds: "kisaniurjaa:<kind>:<id>". */
const fmQrText = (id: string) => `kisaniurjaa:fm:${id}`;

type Detector = { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> };

/** Full-screen camera that reads a farmer's or Kisani Didi's QR code and opens their profile. */
function Scanner({ onClose }: { onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const nav = useNav();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | undefined;
    let timer: number | undefined;
    let stopped = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        if (stopped) return stream.getTracks().forEach((t) => t.stop());
        const v = video.current!;
        v.srcObject = stream;
        await v.play();
        const BD = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector }).BarcodeDetector;
        if (!BD) return;
        const detector = new BD({ formats: ['qr_code'] });
        const tick = async () => {
          if (stopped) return;
          const found = await detector.detect(v).catch(() => []);
          const text = found[0]?.rawValue;
          if (text) return open(text);
          timer = window.setTimeout(tick, 300);
        };
        tick();
      } catch {
        setError('The camera isn’t available. Allow camera access in your phone’s settings and try again.');
      }
    })();
    const open = (text: string) => {
      const [, kind, id] = text.split(':');
      const farmer = kind === 'farmer' && FARMERS.find((f) => f.id === id);
      const didi = kind === 'didi' && MANAGED_DIDIS.find((d) => d.id === id);
      if (farmer) return (onClose(), nav(`/farmers/${farmer.id}`));
      if (didi) return (onClose(), nav(`/didis/${didi.id}`));
      toast({ message: 'This isn’t a Kisani Urjaa farmer or Kisani Didi QR code.', tone: 'error' });
      timer = window.setTimeout(() => !stopped && onClose(), 1200);
    };
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [nav, onClose, toast]);

  return (
    <div className={s.camera} role="dialog" aria-label="Scan QR code">
      {error ? (
        <div className={s.done} style={{ color: '#fff', alignSelf: 'center' }}>
          <CameraOff aria-hidden width={40} height={40} />
          <p style={{ color: '#fff' }}>{error}</p>
        </div>
      ) : (
        <div style={{ position: 'relative', minHeight: 0 }}>
          <video ref={video} playsInline muted />
          <span className={s.frame} aria-hidden />
          <p className={s.camHint}>Point the camera at a farmer’s or Kisani Didi’s QR code.</p>
        </div>
      )}
      <div className={s.camBar}>
        <Button size="lg" block icon={<X aria-hidden />} onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  );
}

/** Scan QR (Farm Manager): his own QR code, and a scanner for farmers’ and Kisani Didis’ codes. */
export default function ScanQr() {
  const [scanning, setScanning] = useState(false);
  const { d, size } = useMemo(() => qrPath(qrMatrix(fmQrText(FM_PROFILE.id))), []);
  return (
    <Screen title="My QR code" backTo="/home">
      <PageTitle kicker={FM_PROFILE.role} title="My QR code" />
      <div className={s.page}>
        <div className={s.qrCard}>
          <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`QR code for ${FM_PROFILE.id}`} shapeRendering="crispEdges">
            <rect width={size} height={size} fill="#fff" />
            <path d={d} fill="#1f1a17" />
          </svg>
          <strong>{FM_PROFILE.name}</strong>
          <small className="didi-num">{FM_PROFILE.id}</small>
        </div>
        <div className={s.scanBtn}>
          <Button size="lg" block icon={<ScanLine aria-hidden />} onClick={() => setScanning(true)}>
            Scan QR
          </Button>
        </div>
      </div>
      {scanning && createPortal(<Scanner onClose={() => setScanning(false)} />, document.getElementById('fj3-frame') ?? document.body)}
    </Screen>
  );
}
