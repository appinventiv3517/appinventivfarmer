import { Mail, MessageCircle, Phone } from 'lucide-react';
import { SUPPORT } from '@/data/people';
import { Screen, PageTitle } from '../../layout/Screen';
import { Row, RowGroup } from '../../ui/Blocks';
import s from './Profile.module.css';

export default function Contact() {
  return (
    <Screen title="Contact us" backTo="/profile">
      <PageTitle title="Contact us" deck="The Kisani Urjaa support team for Kisani Partners." />
      <div className={s.sub}>
        <RowGroup>
          <Row icon={<Phone aria-hidden />} title="Call support" subtitle={SUPPORT.phoneLabel} onClick={() => (window.location.href = `tel:${SUPPORT.phone}`)} />
          <Row icon={<MessageCircle aria-hidden />} title="WhatsApp" subtitle="Message us any time" onClick={() => window.open(`https://wa.me/91${SUPPORT.whatsapp}`, '_blank')} />
          <Row icon={<Mail aria-hidden />} title="Email" subtitle={SUPPORT.email} onClick={() => (window.location.href = `mailto:${SUPPORT.email}`)} />
        </RowGroup>
      </div>
    </Screen>
  );
}
