import { useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FileText, ImagePlus, Video, X } from 'lucide-react';
import { useToast } from '@/d3/ui/Toast';
import { Photo } from '@/d3/photo/Photo';
import { SPRING_SOFT } from '@/d3/motion/tokens';
import type { Proof } from '../../data/tasks';
import s from './Tasks.module.css';

const MAX = 30 * 1024 * 1024;

function kb(n?: number) {
  if (!n) return '';
  return n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

/** One proof, as a tile. */
export function ProofTile({ proof, onRemove }: { proof: Proof; onRemove?: () => void }) {
  return (
    <div className={s.proof}>
      {proof.kind === 'photo' && proof.url ? <img src={proof.url} alt={proof.name} /> : proof.kind === 'photo' && proof.slot ? <Photo id={proof.slot} ratio="fill" alt={proof.name} /> : (
        <span className={s.proofDoc}>
          {proof.kind === 'video' ? <Video aria-hidden /> : <FileText aria-hidden />}
          <small>{proof.name}</small>
          <small>{kb(proof.size)}</small>
        </span>
      )}
      {onRemove && (
        <button type="button" className={s.proofRemove} onClick={onRemove} aria-label={`Remove ${proof.name}`}>
          <X aria-hidden />
        </button>
      )}
    </div>
  );
}

export const MAX_PROOFS = 5;
const TYPES = ['image/jpeg', 'image/png', 'video/mp4'];

/** Up to five photos (JPG, PNG) and videos (MP4) as proof, 30 MB each. They stay on this device. */
export function ProofPicker({ value, onChange, photosOnly }: { value: Proof[]; onChange: (p: Proof[]) => void; photosOnly?: boolean }) {
  const types = photosOnly ? TYPES.slice(0, 2) : TYPES;
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const add = async (files: FileList | null) => {
    const next: Proof[] = [];
    let problem = '';
    for (const f of Array.from(files ?? [])) {
      if (value.length + next.length >= MAX_PROOFS) problem = `You can add up to ${MAX_PROOFS} ${photosOnly ? 'photos' : 'photos and videos'}.`;
      else if (!types.includes(f.type)) problem = `${f.name} isn’t a ${photosOnly ? 'JPG or PNG' : 'JPG, PNG or MP4'} file.`;
      else if (f.size > MAX) problem = `${f.name} is over 30 MB. Choose a smaller one.`;
      else {
        const kind = f.type.startsWith('image/') ? 'photo' : 'video';
        next.push({ id: Math.random().toString(36).slice(2, 9), kind, name: f.name, size: f.size, url: kind === 'photo' ? await shrink(f) : undefined });
      }
    }
    if (next.length) onChange([...value, ...next]);
    if (problem) toast({ message: problem, tone: 'error' });
  };
  return (
    <ul className={s.proofGrid}>
      <AnimatePresence initial={false}>
        {value.map((p) => (
          <motion.li key={p.id} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={SPRING_SOFT}>
            <ProofTile proof={p} onRemove={() => onChange(value.filter((x) => x.id !== p.id))} />
          </motion.li>
        ))}
      </AnimatePresence>
      {value.length < MAX_PROOFS && (
        <li>
          <button type="button" className={`${s.addProof} ${s.uploadTile}`} onClick={() => input.current?.click()}>
            <ImagePlus aria-hidden />
            Upload
            <small>
              ({value.length}/{MAX_PROOFS})
            </small>
          </button>
          <input ref={input} type="file" hidden multiple accept={types.join()} onChange={(e) => (add(e.target.files), (e.target.value = ''))} />
        </li>
      )}
    </ul>
  );
}

/** Up to five photos, no videos. */
export const PhotoPicker = (p: { value: Proof[]; onChange: (p: Proof[]) => void }) => <ProofPicker {...p} photosOnly />;

/** Photos are scaled down to 640 px so they fit in this device's storage. */
function shrink(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, 640 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = () => resolve(undefined);
    img.src = url;
  });
}
