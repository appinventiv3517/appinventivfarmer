import { useRef } from 'react';
import { Camera, ImageIcon, Trash2 } from 'lucide-react';
import { Sheet } from '@/d3/ui/Sheet';
import { Button } from './Button';

/**
 * Where a profile photo comes from: the camera or the gallery, and Remove
 * photo when one is set. Pass the chosen file to onPick.
 */
export function PhotoSource({ open, onClose, onPick, onRemove, hasPhoto }: { open: boolean; onClose: () => void; onPick: (f: File) => void; onRemove?: () => void; hasPhoto: boolean }) {
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const take = (f?: File) => {
    onClose();
    if (f) onPick(f);
  };
  return (
    <>
      <input ref={camera} type="file" accept="image/*" capture="user" hidden data-testid="photo-camera" onChange={(e) => (take(e.target.files?.[0]), (e.target.value = ''))} />
      <input ref={gallery} type="file" accept="image/*" hidden data-testid="photo-gallery" onChange={(e) => (take(e.target.files?.[0]), (e.target.value = ''))} />
      <Sheet open={open} onClose={onClose} kicker="Profile photo" title={hasPhoto ? 'Change photo' : 'Add photo'}>
        <div className="fj3-stack" style={{ ['--gap' as string]: '8px', paddingBottom: 8 }}>
          <Button block icon={<Camera aria-hidden />} onClick={() => camera.current?.click()}>
            Take photo
          </Button>
          <Button block variant="secondary" icon={<ImageIcon aria-hidden />} onClick={() => gallery.current?.click()}>
            Choose from gallery
          </Button>
          {hasPhoto && onRemove && (
            <Button block variant="ghost" icon={<Trash2 aria-hidden />} onClick={() => (onRemove(), onClose())}>
              Remove photo
            </Button>
          )}
        </div>
      </Sheet>
    </>
  );
}
