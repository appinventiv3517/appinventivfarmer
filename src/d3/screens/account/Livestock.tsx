import { useState } from 'react';
import { LIVESTOCK_KINDS, actions, useStore, type Livestock as L } from '@/services/store';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { Counter } from '../../ui/Controls';
import { useToast } from '../../ui/Toast';
import { useNav } from '../../nav';
import s from './Account.module.css';

/** Livestock: how many of each animal the farmer keeps. */
export default function Livestock() {
  const nav = useNav();
  const toast = useToast();
  const saved = useStore((st) => st.livestock);
  const [l, setL] = useState<L>(saved);
  const total = Object.values(l).reduce((a, b) => a + b, 0);
  const dirty = LIVESTOCK_KINDS.some((k) => l[k.value] !== saved[k.value]);
  return (
    <Screen
      title="Livestock"
      backTo="/account"
      footer={
        <Button size="lg" block disabled={!dirty} onClick={() => (actions.setLivestock(l), toast({ message: 'Livestock saved', tone: 'success' }), nav(-1))}>
          {dirty ? 'Save' : 'No changes yet'}
        </Button>
      }
    >
      <PageTitle kicker="My farm" title="Livestock" deck={total ? `${total} animals in all` : 'Add the animals you keep.'} />
      <div className={s.sub}>
        {LIVESTOCK_KINDS.map((k) => (
          <div key={k.value} className={s.card} style={{ padding: '12px 16px' }}>
            <div className={s.machineHead}>
              <span>
                <span className={s.cardTitle}>{k.label}</span>
                {k.note && <small className={s.livestockNote}>{k.note}</small>}
              </span>
              <Counter value={l[k.value]} onChange={(n) => setL({ ...l, [k.value]: n })} label={k.label} max={500} />
            </div>
          </div>
        ))}
      </div>
    </Screen>
  );
}
