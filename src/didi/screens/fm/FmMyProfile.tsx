import { formatDate, formatPhone, initials } from '@/lib/format';
import { Screen, PageTitle } from '../../layout/Screen';
import { Facts, Section } from '../../ui/Kit';
import { FM_PROFILE } from '../../data/fm';
import s from './Fm.module.css';

/** The Farm Manager's own details, as Kisani Urjaa holds them. */
export default function FmMyProfile() {
  const p = FM_PROFILE;
  return (
    <Screen title="My profile" backTo="/profile">
      <PageTitle kicker={p.role} title="My profile" />
      <div className={s.page}>
        <div className={s.head}>
          <span className={s.avatar}>{initials(p.name)}</span>
          <span className={s.headText}>
            <strong style={{ font: 'var(--fj3-sub)' }}>{p.name}</strong>
            <span className={s.idTag}>{p.id}</span>
          </span>
        </div>
        <Section title="Details" id="fm-det">
          <Facts
            items={[
              { label: 'Role', value: p.role },
              { label: 'Mobile number', value: <span className="didi-num">{formatPhone(p.phone)}</span> },
              { label: 'Email', value: p.email },
              { label: 'District', value: p.district },
              { label: 'State', value: p.state },
              { label: 'Joined', value: formatDate(p.joined) },
            ]}
          />
        </Section>
      </div>
    </Screen>
  );
}
