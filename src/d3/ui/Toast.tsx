import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Check, Info } from 'lucide-react';
import s from './Toast.module.css';
import { SPRING } from '../motion/tokens';

export interface ToastOptions {
  message: string;
  tone?: 'success' | 'error' | 'info';
  action?: { label: string; onClick: () => void };
  duration?: number;
  /** Raised just before leaving the screen: shown on the next one instead of being cleared. */
  carry?: boolean;
}

interface Item extends ToastOptions {
  id: number;
}

const Ctx = createContext<(t: ToastOptions) => void>(() => {});
export const useToast = () => useContext(Ctx);
const ClearCtx = createContext<() => void>(() => {});
/** Clears every toast, e.g. when a success card replaces the form that raised an error. */
export const useClearToasts = () => useContext(ClearCtx);

const ICON = { success: Check, error: AlertTriangle, info: Info };

/** Direction 02 toasts: a night-ink strip with a timer line. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const next = useRef(1);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const [root, setRoot] = useState<HTMLElement | null>(null);
  useEffect(() => setRoot(document.getElementById('fj3-overlay')), []);

  // A toast belongs to the screen that raised it: clear it when the screen changes.
  const { pathname } = useLocation();
  const clear = useCallback(() => {
    setItems([]);
    timers.current.forEach((t) => clearTimeout(t));
    timers.current.clear();
  }, []);
  useEffect(() => setItems((l) => l.filter((t) => t.carry).map((t) => ({ ...t, carry: false }))), [pathname]);

  const dismiss = useCallback((id: number) => {
    setItems((l) => l.filter((t) => t.id !== id));
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
  }, []);

  const show = useCallback(
    (t: ToastOptions) => {
      const id = next.current++;
      const duration = t.duration ?? (t.action ? 6000 : 3800);
      setItems((l) => [...l.slice(-1), { ...t, id, duration }]);
      timers.current.set(id, setTimeout(() => dismiss(id), duration));
    },
    [dismiss],
  );
  const value = useMemo(() => show, [show]);

  return (
    <Ctx.Provider value={value}>
      <ClearCtx.Provider value={clear}>{children}</ClearCtx.Provider>
      {root &&
        createPortal(
          <div className={s.region} role="status" aria-live="polite">
            <AnimatePresence initial={false}>
              {items.map((t) => {
                const tone = t.tone ?? 'success';
                const Icon = ICON[tone];
                return (
                  <motion.div key={t.id} layout className={`${s.toast} ${s[tone]}`} initial={{ opacity: 0, y: 30, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, transition: { duration: 0.18 } }} transition={SPRING}>
                    <span className={s.icon} aria-hidden>
                      <Icon />
                    </span>
                    <span className={s.msg}>{t.message}</span>
                    {t.action && (
                      <button
                        type="button"
                        className={s.action}
                        onClick={() => {
                          t.action!.onClick();
                          dismiss(t.id);
                        }}
                      >
                        {t.action.label}
                      </button>
                    )}
                    <motion.span className={s.timer} initial={{ scaleX: 1 }} animate={{ scaleX: 0 }} transition={{ duration: (t.duration ?? 3800) / 1000, ease: 'linear' }} aria-hidden />
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>,
          root,
        )}
    </Ctx.Provider>
  );
}
