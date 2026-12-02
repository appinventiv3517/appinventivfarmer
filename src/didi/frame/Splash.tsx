import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PARTNER_LOGO_ALT, partnerLogoUrl as logoUrl } from '../ui/PartnerLogo';
import { useReducedMotion } from '@/lib/theme';
import { getStatusTone, setStatusTone } from '@/lib/statusTone';
import { SPRING_SOFT } from '@/d3/motion/tokens';
import s from '@/d3/frame/Splash.module.css';

/**
 * Kisani Partner launch (the Farmer App splash): the full client logo on warm ivory, a brown-to-gold loading
 * bar and "For Kisani Partners across India". Fades into the app. Tap to skip.
 */
export function Splash() {
  const reduced = useReducedMotion();
  const duration = reduced ? 700 : 1900;
  const [show, setShow] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setShow(false), duration);
    return () => clearTimeout(t);
  }, [duration]);
  useEffect(() => {
    if (!show) return;
    const prev = getStatusTone();
    setStatusTone('dark');
    return () => setStatusTone(prev);
  }, [show]);
  return (
    <AnimatePresence>
      {show && (
        <motion.div className={s.splash} onClick={() => setShow(false)} initial={false} exit={{ opacity: 0, scale: 1.04, transition: { duration: 0.45, ease: [0.4, 0, 0.2, 1] } }} data-testid="didi-splash">
          <motion.img
            src={logoUrl}
            alt={PARTNER_LOGO_ALT}
            className={s.logo}
            initial={{ opacity: 0, scale: 0.86, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ ...SPRING_SOFT, delay: 0.1 }}
            draggable={false}
          />
          <div className={s.bar} role="progressbar" aria-label="Loading">
            <motion.span className={s.fill} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: duration / 1000 - 0.2, ease: [0.4, 0, 0.2, 1] }} />
          </div>
          <motion.p className={s.foot} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
            For Kisani Partners across India
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
