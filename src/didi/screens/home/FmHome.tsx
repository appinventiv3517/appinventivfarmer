import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight, Plus, QrCode } from 'lucide-react';
import { initials } from '@/lib/format';
import { TAP } from '@/d3/motion/tokens';
import { Screen } from '../../layout/Screen';
import { SectionHead } from '../../ui/Blocks';
import { Bar } from '../../ui/Kit';
import { useFarmers, useNotifications, useProfile } from '../../store';
import { completion } from '../../data/farmers';
import { MANAGED_DIDIS } from '../../data/fm';
import { DidiRow } from '../fm/DidiRow';
import { useNav } from '../../nav';
import { to } from '../../paths';
import { AttendanceCard, Hero, WeatherCard } from './Home';
import { InView } from '@/d3/motion/Reveal';
import s from './Home.module.css';
import f from './FmHome.module.css';

/**
 * Farm Manager Home: weather, Attendance and Scan QR, the farmers in the
 * cluster, the Kisani Didis who report to the manager, and Add Farmer.
 */
export default function FmHome() {
  const farmers = useFarmers();
  const nav = useNav();
  const unread = useNotifications().unread.length;
  const me = useProfile();
  return (
    <Screen
      title="Home"
      variant="bare"
      tabRoot
      lightTop
      heroHeight={380}
      overlay={
        <motion.button type="button" whileTap={TAP} className={f.fab} onClick={() => nav('/farmers/new')} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
          <Plus aria-hidden /> Add Farmer
        </motion.button>
      }
    >
      <div className={s.home}>
        <Hero name={me.name} unread={unread} sub={me.cluster} />

        <div className={s.overlap}>
          <AttendanceCard />
        </div>

        <InView className={s.scanWrap}>
          <motion.button type="button" whileTap={TAP} className={s.scan} onClick={() => nav('/scan')}>
            <span className={s.scanIcon}>
              <QrCode aria-hidden />
            </span>
            <span className={s.scanText}>
              <strong>Scan QR</strong>
              <small>Scan a farmer’s or Kisani Didi’s code, or show yours</small>
            </span>
            <ChevronRight aria-hidden className={s.scanArrow} />
          </motion.button>
        </InView>

        <section className={s.section} aria-labelledby="wx-h">
          <SectionHead id="wx-h" title="Today’s weather" />
          <div className={s.gutter}>
            <WeatherCard />
          </div>
        </section>

        <section className={s.section} aria-labelledby="farmers-h">
          <SectionHead id="farmers-h" title="My farmers" meta={`${farmers.length} farmers`} to="/farmers" action="See all" />
          <div className={s.farmers}>
            {farmers.slice(0, 4).map((x) => (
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
          <SectionHead id="kd-h" title="Kisani Didi" meta={`${MANAGED_DIDIS.length} report to you`} to="/didis" action="See all" />
          <ul className={f.didis}>
            {MANAGED_DIDIS.slice(0, 3).map((d) => (
              <DidiRow key={d.id} d={d} />
            ))}
          </ul>
        </section>

        <div className={f.fabSpace} aria-hidden />
      </div>
    </Screen>
  );
}
