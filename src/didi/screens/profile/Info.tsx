import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { Sheet } from '@/d3/ui/Sheet';
import { useToast } from '@/d3/ui/Toast';
import { Button } from '../../ui/Button';
import { didi } from '../../store';
import { useNav } from '../../nav';
import { PartnerLogo } from '../../ui/PartnerLogo';
import { Photo } from '@/d3/photo/Photo';
import { Screen, PageTitle } from '../../layout/Screen';
import { EmptyState, Note } from '../../ui/Blocks';
import s from './Profile.module.css';

const DOCS: Record<string, { title: string; kicker: string; sections: { h: string; p: string }[] }> = {
  about: {
    title: 'About Kisani Urjaa',
    kicker: 'From waste to wealth',
    sections: [
      { h: 'What we do', p: 'Kisani Urjaa helps farmers clear crop residue without burning it, and returns it to the soil as fermented organic manure (FOM).' },
      { h: 'Kisani Didis', p: 'Kisani Didis are women from farming villages who partner with Kisani Urjaa. They register farmers, record land and crops, run village meetings and are the first person a farmer calls.' },
      { h: 'This app', p: 'Kisani Partner is the app for Kisani Urjaa’s field partners. Kisani Didis use it to see their tasks, their farmers, their attendance and their payments. The Farmer App is its companion for farmers.' },
    ],
  },
  privacy: {
    title: 'Privacy policy',
    kicker: 'Summary',
    sections: [
      { h: 'What the app stores', p: 'Your profile, attendance times and location at check-in, task updates and the photos or files you upload as proof, and the farmer records you work with.' },
      { h: 'Farmers’ information', p: 'Farmer details are visible to you only for farmers in your cluster. Share them only for Kisani Urjaa work.' },
      { h: 'Camera and location', p: 'The camera is used only for your check-in and check-out selfies, proof photos and ID documents. Location is captured only when you check in or out.' },
    ],
  },
  terms: {
    title: 'Terms & conditions',
    kicker: 'Summary',
    sections: [
      { h: 'Your account', p: 'Your Partner ID is for you only. Don’t share your password or OTP with anyone, including farmers.' },
      { h: 'Tasks and proof', p: 'Proof you upload should be from the work you did. Kisani Urjaa reviews every submission.' },
      { h: 'Payments', p: 'Payments are made and recorded by Kisani Urjaa. The app shows them; it does not set amounts.' },
    ],
  },
};

/** Delete account, from the privacy policy. Asks first; then clears this device and returns to the welcome screens. */
function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const nav = useNav();
  const confirm = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 900));
    didi.resetAll();
    toast({ message: 'Your account has been deleted', tone: 'info' });
    nav('/welcome', { replace: true });
  };
  return (
    <div className={`${s.gutter} ${s.deleteBox}`}>
      <h2>Delete account</h2>
      <p>Your Kisani Partner account, profile and bank accounts will be deleted, and you will be logged out. This can’t be undone.</p>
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
        description="Your profile, bank accounts and settings will be deleted and you will be logged out. This can’t be undone."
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

export default function Info() {
  const { doc = '' } = useParams();
  const c = DOCS[doc];
  if (!c)
    return (
      <Screen title="Page" backTo="/profile">
        <EmptyState animation="search" title="Page not found" />
      </Screen>
    );
  return (
    <Screen title={c.title} backTo="/profile">
      <PageTitle kicker={c.kicker} title={c.title} />
      <div className={s.sub}>
        {doc === 'about' && (
          <>
            <div className={s.brandBox}>
              <PartnerLogo height={110} />
            </div>
            <div className={s.gutter}>
              <Photo id="kisani-straw-field" ratio="16/9" className={s.infoPhoto} />
            </div>
          </>
        )}
        <div className={`${s.gutter} ${s.prose}`}>
          {c.sections.map((sec, i) => (
            <div key={sec.h}>
              <h2>
                <span className={s.num}>{String(i + 1).padStart(2, '0')}</span>
                {sec.h}
              </h2>
              <p>{sec.p}</p>
            </div>
          ))}
        </div>
        {doc !== 'about' && (
          <div className={s.gutter}>
            <Note tone="warning">Placeholder summary for the prototype. Kisani Urjaa will provide the final, reviewed text.</Note>
          </div>
        )}
        {doc === 'privacy' && <DeleteAccount />}
      </div>
    </Screen>
  );
}
