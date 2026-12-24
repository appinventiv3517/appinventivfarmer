import { useState } from 'react';
import { Clock, Mail, MessageCircle, Phone, Send } from 'lucide-react';
import { SUPPORT } from '@/data/people';
import { TextArea } from '@/d3/ui/Field';
import { Chip, ChipRow } from '@/d3/ui/Controls';
import { useToast } from '@/d3/ui/Toast';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { Row, RowGroup } from '../../ui/Blocks';
import s from './Profile.module.css';

const TOPICS = ['Tasks', 'Payments', 'Attendance', 'Farmers', 'App problem', 'Other'];

/** Contact us: the client's own wording, the ways to reach support, and a message form. */
export default function Contact() {
  const toast = useToast();
  const [topic, setTopic] = useState('Tasks');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (msg.trim().length < 10) return setErr('Tell us a little more (at least 10 characters).');
    setBusy(true);
    await new Promise((r) => setTimeout(r, 800));
    setBusy(false);
    setMsg('');
    toast({ message: 'Message sent. Support will call you back.', tone: 'success' });
  };
  return (
    <Screen title="Contact us" backTo="/profile">
      <PageTitle title="Contact us" />
      <div className={s.sub}>
        <div className={s.contactText}>
          <p>We value your trust and are always here to assist you with any questions, issues, or feedback you may have. At Kisani Urjaa, our support team works every day to make sure farmers get the help they need without delays.</p>
          <p>Whether you need assistance with using the app, understanding a service, recovering your account, or reporting a problem — feel free to reach out to us.</p>
        </div>
        <RowGroup>
          <Row icon={<Phone aria-hidden />} title="Call support" subtitle={SUPPORT.phoneLabel} onClick={() => (window.location.href = `tel:${SUPPORT.phone}`)} />
          <Row icon={<MessageCircle aria-hidden />} title="WhatsApp" subtitle="Message us any time" onClick={() => window.open(`https://wa.me/91${SUPPORT.whatsapp}`, '_blank')} />
          <Row icon={<Mail aria-hidden />} title="Email" subtitle={SUPPORT.email} onClick={() => (window.location.href = `mailto:${SUPPORT.email}`)} />
          <Row icon={<Clock aria-hidden />} title="Hours" subtitle={SUPPORT.hours} chevron={false} />
        </RowGroup>
        <div className={s.contactText}>
          <h2>About our support</h2>
          <p>Our team includes trained agricultural experts, technical professionals, and customer care executives who ensure that every query is handled with care. We constantly monitor feedback from farmers and implement improvements to make our platform better with each update.</p>
          <p>Your thoughts matter to us. If you believe we can improve something, if you want to suggest a new feature, or if you simply want to share your experience — we would love to hear from you.</p>
          <p>Kisani Urjaa stands with farmers, always.</p>
        </div>
        <div className={`${s.gutter} ${s.contactForm}`}>
          <p className={s.groupLabel}>Send a message</p>
          <ChipRow label="Topic" className={s.contactTopics}>
            {TOPICS.map((t) => (
              <Chip key={t} selected={topic === t} onClick={() => setTopic(t)}>
                {t}
              </Chip>
            ))}
          </ChipRow>
          <TextArea label="Message" placeholder="What do you need help with?" maxLength={400} value={msg} onChange={(e) => (setMsg(e.target.value), setErr(null))} error={err} />
          <Button size="lg" block icon={<Send aria-hidden />} onClick={send} loading={busy}>
            Send
          </Button>
        </div>
      </div>
    </Screen>
  );
}
