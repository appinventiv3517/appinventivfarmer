import { useState } from 'react';
import { Star } from 'lucide-react';
import { TextArea } from '@/d3/ui/Field';
import { useToast } from '@/d3/ui/Toast';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { useReturn } from '../../nav';
import type { Proof } from '../../data/tasks';
import { ProofPicker } from '../tasks/ProofPicker';
import t from '../tasks/Tasks.module.css';
import s from './Complaints.module.css';

/** Share feedback: comments, a star rating, and photos or videos. */
export default function Feedback() {
  const goBack = useReturn();
  const toast = useToast();
  const [text, setText] = useState('');
  const [stars, setStars] = useState(0);
  const [files, setFiles] = useState<Proof[]>([]);
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 700));
    toast({ message: 'Thank you for your feedback', tone: 'success', carry: true });
    goBack('/profile');
  };
  return (
    <Screen
      title="Share feedback"
      backTo="/profile"
      footer={
        <Button size="lg" block onClick={send} disabled={!stars && !text.trim()} loading={busy}>
          Submit
        </Button>
      }
    >
      <PageTitle title="Share feedback" />
      <div className={s.form}>
        <TextArea label="Please share your valuable feedback" placeholder="Write here" maxLength={500} rows={5} value={text} onChange={(e) => setText(e.target.value)} />
        <div className={s.rate} role="radiogroup" aria-label="Rating">
          <p>Your suggestion can help us improve</p>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`} className={n <= stars ? s.starOn : ''} onClick={() => setStars(n)}>
              <Star aria-hidden />
            </button>
          ))}
        </div>
        <section aria-labelledby="fu-h">
          <h3 className={t.fieldLabel} id="fu-h">
            Upload photos &amp; videos (max 5)
          </h3>
          <p className={t.fieldHint}>JPG, PNG or MP4, up to 30 MB each.</p>
          <ProofPicker value={files} onChange={setFiles} />
        </section>
      </div>
    </Screen>
  );
}
