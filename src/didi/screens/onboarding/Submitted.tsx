import { Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { RefreshCw, UserCheck } from 'lucide-react';
import { useToast } from '@/d3/ui/Toast';
import { formatDateTime } from '@/lib/format';
import { SPRING_SOFT } from '@/d3/motion/tokens';
import o from '@/d3/screens/onboarding/Onboarding.module.css';
import { Button } from '../../ui/Button';
import { useDidi } from '../../store';
import { to } from '../../paths';
import s from './Setup.module.css';

/** After the profile is sent: Kisani Urjaa reviews it. Nothing else to do here. */
export default function Submitted() {
  const acc = useDidi((st) => st.newAccount);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  /** Asks Kisani Urjaa for the review result. In the prototype the review is always still open. */
  const refresh = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 900));
    setBusy(false);
    toast({ message: 'Your profile is still under review. We’ll notify you when it’s approved.', tone: 'info' });
  };
  if (!acc) return <Navigate to={to('/login')} replace />;
  if (acc.step !== 'submitted') return <Navigate to={to(`/setup/${acc.step}`)} replace />;
  return (
    <div className={o.done}>
      <motion.div className={o.doneCard} role="status" aria-live="polite" initial={{ opacity: 0, y: 18, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={SPRING_SOFT}>
        <motion.span className={o.doneIcon} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ ...SPRING_SOFT, delay: 0.12 }} aria-hidden>
          <UserCheck />
        </motion.span>
        <h1 className={o.doneTitle}>Thanks for joining us!</h1>
        <p className={o.doneText}>Our team will review your profile and notify you. This usually takes 24–48 hours.</p>
        {acc.submittedAt && <p className={s.foot}>Sent {formatDateTime(acc.submittedAt)} · User ID {acc.userId}</p>}
        <Button block icon={<RefreshCw aria-hidden />} onClick={refresh} loading={busy}>
          Refresh status
        </Button>
      </motion.div>
      <p className={s.foot} style={{ position: 'absolute', left: 0, right: 0, bottom: 'calc(24px + var(--safe-bottom))' }}>
        You can close the app and check back later to see your verification status.
      </p>
    </div>
  );
}
