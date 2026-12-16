import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight, MessageCircle, Phone, Plus, QrCode, UserRoundCheck } from 'lucide-react';
import { formatPhone, formatTime, initials } from '@/lib/format';
import { TAP } from '@/d3/motion/tokens';
import { Screen } from '../../layout/Screen';
import { SectionHead } from '../../ui/Blocks';
import { Bar } from '../../ui/Kit';
import { useDidi, useToday } from '../../store';
import { FARMERS, completion } from '../../data/farmers';
import { FM_PROFILE, MANAGED_DIDIS } from '../../data/fm';
import { useNav } from '../../nav';
import { to } from '../../paths';
import { Hero, WeatherCard } from './Home';
import s from './Home.module.css';
import f from './FmHome.module.css';

/**
 * Farm Manager Home: weather, Attendance and Scan QR, the farmers in the
 * cluster, the Kisani Didis who report to the manager, and Add Farmer.
 */
export default function FmHome() {
  const nav = useNav();
  const unread = useDidi((st) => st.unread.length);
  const today = useToday();
  const state = !today?.in ? 'none' : today.out ? 'done' : 'working';
  return (
    <Screen title="Home" variant="bare" tabRoot lightTop heroHeight={380}>
      <div className={s.home}>
        <Hero name={FM_PROFILE.name} unread={unread} sub={`${FM_PROFILE.role} · ${FM_PROFILE.district}`} />

        <div className={`${s.overlap} ${f.actions}`}>
          <motion.button type="button" whileTap={TAP} className={f.action} onClick={() => nav('/attendance')}>
            <span className={`${f.actionIcon} ${f[`att_${state}`]}`}>
              <UserRoundCheck aria-hidden />
            </span>
            <span className={f.actionText}>
              <strong>Attendance</strong>
              <small>{state === 'none' ? 'Not marked' : state === 'working' ? `In at ${formatTime(today!.in!)}` : 'Day complete'}</small>
            </span>
          </motion.button>
          <motion.button type="button" whileTap={TAP} className={f.action} onClick={() => nav('/scan')}>
            <span className={f.actionIcon}>
              <QrCode aria-hidden />
            </span>
            <span className={f.actionText}>
              <strong>Scan QR</strong>
              <small>My QR code</small>
            </span>
          </motion.button>
        </div>

        <section className={s.section} aria-labelledby="wx-h">
          <SectionHead id="wx-h" title="Today’s weather" />
          <div className={s.gutter}>
            <WeatherCard />
          </div>
        </section>

        <section className={s.section} aria-labelledby="farmers-h">
          <SectionHead id="farmers-h" title="My farmers" meta={`${FARMERS.length} farmers`} to="/farmers" action="See all" />
          <div className={s.farmers}>
            {FARMERS.slice(0, 4).map((x) => (
              <Link key={x.id} to={to(`/farmers/${x.id}`)} className={s.farmer}>
                <span className={s.farmerAvatar}>{initials(x.name)}</span>
                <span className={s.farmerName}>{x.name.split(' ')[0]}</span>
                <span className={s.farmerVillage}>{x.village}</span>
                <span className={s.farmerPct}>
                  <Bar value={completion(x)} label={`Profile ${completion(x)}% complete`} tone={completion(x) === 100 ? 'green' : 'clay'} />
                  <small>{completion(x)}%</small>
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className={s.section} aria-labelledby="kd-h">
          <SectionHead id="kd-h" title="Kisani Didi" meta={`${MANAGED_DIDIS.length} report to you`} />
          <ul className={f.didis}>
            {MANAGED_DIDIS.map((d) => (
              <li key={d.id} className={f.didi}>
                <Link to={to(`/didis/${d.id}`)} className={f.didiMain}>
                  <span className={f.didiAvatar}>{initials(d.name)}</span>
                  <span className={f.didiText}>
                    <strong>{d.name}</strong>
                    <small>
                      <span className="didi-num">{d.id}</span> · {d.village}
                    </small>
                    <small className="didi-num">
                      <Phone aria-hidden /> {formatPhone(d.phone)}
                    </small>
                  </span>
                  <ChevronRight aria-hidden className={f.didiChev} />
                </Link>
                <a className={f.wa} href={`https://wa.me/91${d.phone}`} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${d.name}`}>
                  <MessageCircle aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <div className={f.fabSpace} aria-hidden />
      </div>
      {createPortal(
        <motion.button type="button" whileTap={TAP} className={f.fab} onClick={() => nav('/farmers/new')} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
          <Plus aria-hidden /> Add Farmer
        </motion.button>,
        document.getElementById('fj3-frame') ?? document.body,
      )}
    </Screen>
  );
}
