import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Check, ClipboardList, Factory, Tractor, UserRound, Wrench } from 'lucide-react';
import { TAP } from '@/d3/motion/tokens';
import { didi, getDidi } from '../../store';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { PartnerLogo } from '../../ui/PartnerLogo';
import { useNav } from '../../nav';
import s from '../profile/Profile.module.css';

/** The roles that sign in to Kisani Partner. */
export const ROLES = [
  { id: 'kisani-didi', label: 'Kisani Didi', icon: UserRound },
  { id: 'farm-manager', label: 'Farm Manager', icon: ClipboardList },
  { id: 'farm-operator', label: 'Farm Operator', icon: Tractor },
  { id: 'om', label: 'O&M', icon: Wrench },
  { id: 'mtcc', label: 'MTCC', icon: Factory },
] as const;

/** After the intro and before the language: pick the role that best describes you. */
export default function ChooseRole() {
  const nav = useNav();
  const [role, setRole] = useState<string | undefined>(getDidi().session.role);
  return (
    <Screen
      title="Welcome"
      backTo="/welcome"
      backFixed
      footer={
        <Button size="lg" block iconRight={<ArrowRight aria-hidden />} disabled={!role} onClick={() => role && (didi.setRole(role), nav('/welcome/language'))}>
          Continue
        </Button>
      }
    >
      <div style={{ display: 'grid', justifyItems: 'center', padding: '4px 0 8px' }}>
        <PartnerLogo height={96} />
      </div>
      <PageTitle title="Welcome" deck="Select the role that describes you." />
      <div className={s.langs} role="radiogroup" aria-label="Your role">
        {ROLES.map((r) => {
          const on = r.id === role;
          const Icon = r.icon;
          return (
            <motion.button key={r.id} type="button" role="radio" aria-checked={on} whileTap={TAP} className={`${s.lang} ${on ? s.langOn : ''}`} onClick={() => setRole(r.id)}>
              <span className={s.mark}>
                <Icon aria-hidden width={22} height={22} />
              </span>
              <span className={s.langText}>
                <strong>{r.label}</strong>
              </span>
              {on && <Check aria-hidden className={s.check} />}
            </motion.button>
          );
        })}
      </div>
    </Screen>
  );
}
