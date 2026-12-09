import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { actions } from '@/services/store';
import { Button } from '../../ui/Button';
import { Sheet } from '../../ui/Sheet';
import { useToast } from '../../ui/Toast';
import { useNav } from '../../nav';
import p from './MyProfile.module.css';
import { LEGAL } from '@/data/help';
import { Screen, PageTitle } from '../../layout/Screen';
import { EmptyState } from '../../ui/Blocks';
import s from './Account.module.css';

/** Delete account, from the privacy policy (as in the Kisani Didi app). Asks first, then clears this phone. */
function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const nav = useNav();
  const confirm = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 900));
    actions.resetAll();
    toast({ message: 'Your account has been deleted', tone: 'info' });
    nav('/welcome', { replace: true });
  };
  return (
    <div className={p.deleteBox}>
      <h2>Delete account</h2>
      <p>Your Kisani Urjaa account, profile, fields and records on this phone will be deleted, and you will be logged out. This can’t be undone.</p>
      <Button block variant="danger" icon={<Trash2 aria-hidden />} onClick={() => setOpen(true)}>
        Delete account
      </Button>
      <Sheet
        open={open}
        onClose={() => !busy && setOpen(false)}
        variant="dialog"
        tone="danger"
        icon={<Trash2 aria-hidden />}
        title="Delete your account?"
        description="Your profile, fields, records and settings will be deleted and you will be logged out. This can’t be undone."
        footer={
          <div className="fj3-stack" style={{ ['--gap' as string]: '8px' }}>
            <Button block variant="danger" onClick={confirm} loading={busy}>
              Delete account
            </Button>
            <Button block variant="ghost" onClick={() => setOpen(false)} disabled={busy}>
              Cancel
            </Button>
          </div>
        }
      />
    </div>
  );
}

export default function Legal() {
  const { doc = '' } = useParams();
  const c = LEGAL[doc as keyof typeof LEGAL];
  return (
    <Screen title={c?.title ?? 'Legal'} backTo="/account">
      {!c ? (
        <div className="fj3-gutter">
          <EmptyState animation="search" title="Page not found" />
        </div>
      ) : (
        <>
          <PageTitle kicker={`Summary · updated ${c.updated}`} title={c.title} />
          <div className={s.sub}>
            <div className={s.prose}>
              {c.sections.map((sec, i) => (
                <div key={sec.h}>
                  <h2>
                    <span style={{ fontWeight: 300, color: 'var(--fj3-primary)', marginRight: 8 }}>{String(i + 1).padStart(2, '0')}</span>
                    {sec.h}
                  </h2>
                  <p style={{ marginTop: 8 }}>{sec.p}</p>
                </div>
              ))}
            </div>
            {doc === 'privacy' && <DeleteAccount />}
          </div>
        </>
      )}
    </Screen>
  );
}
