import logoUrl from '@/assets/brand/kisani-urjaa-logo.webp';
import { Screen, PageTitle } from '../../layout/Screen';
import { Photo } from '../../photo/Photo';
import { SLOTS, hasFile } from '../../photo/catalog';
import { CREDITS } from '../../photo/credits';
import { StatusTag } from '../../ui/Blocks';
import s from './Account.module.css';

export default function About() {
  return (
    <Screen title="About" backTo="/account">
      <PageTitle kicker="Kisani Urjaa" title="About" />
      <div className={s.sub}>
        <div className={s.brand}>
          <img src={logoUrl} alt="Kisani Urjaa: From Waste to Wealth, for Farmers’ Health" />
        </div>
        <div className={s.prose}>
          <p>Kisani Urjaa works with farmers to turn crop residue into energy and organic manure, so fields are cleared without burning and soil gets richer.</p>
          <p>This app brings together your fields, season records, FOM orders, field bookings, local weather and advice, with your Kisani Didi a tap away.</p>
          <h2>Credits</h2>
        </div>
        <div className={s.credits}>
          <p>
            <strong>Typeface:</strong> Plus Jakarta Sans (SIL Open Font License)
          </p>
          <p>
            <strong>Icons:</strong> Lucide (ISC License)
          </p>
          <p>
            <strong>Animations:</strong> lottie-web (MIT)
          </p>
          <p>
            <strong>Weather:</strong> Open-Meteo
          </p>
        </div>
        {/* The photo slot register (credits, briefs, what still needs replacing) is for the team only. */}
        {import.meta.env.DEV && (
          <ul className={s.slots}>
            {SLOTS.map((x) => {
              const credit = CREDITS[x.id];
              const file = hasFile(x.id);
              return (
                <li key={x.id} className={s.slotRow}>
                  <Photo id={x.id} ratio="1/1" decorative />
                  <div className={s.slotText}>
                    <span className={s.slotId}>{x.id}</span>
                    <span className={s.slotSubject}>{x.subject}</span>
                    <span className={s.slotStatus}>
                      {file && credit?.ai ? <StatusTag tone="warning">AI concept · replace before launch</StatusTag> : file && credit ? <StatusTag tone="success">{credit.author} · {credit.licence}</StatusTag> : file ? <StatusTag tone="danger">Credit missing</StatusTag> : <StatusTag tone="warning">Photo needed</StatusTag>}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p className="fj3-caption fj3-c3">Kisani Urjaa · Version 2.0</p>
      </div>
    </Screen>
  );
}
