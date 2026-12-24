import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight, CircleCheckBig, CalendarClock, QrCode } from 'lucide-react';
import { TAP } from '@/d3/motion/tokens';
import { InView } from '@/d3/motion/Reveal';
import { Screen } from '../../layout/Screen';
import { EmptyState, SectionHead } from '../../ui/Blocks';
import { useDidi, useJobs, useNotifications, useProfile } from '../../store';
import { jobStatus, jobsIn } from '../../data/operator';
import { useNav } from '../../nav';
import { to } from '../../paths';
import { JobRow } from '../operator/JobCard';
import { AttendanceCard, Hero, WeatherCard } from './Home';
import s from './Home.module.css';
import o from '../operator/Operator.module.css';

/** Farm Operator Home: attendance, My QR code, weather, a count of his bookings and the ones still open. */
export default function OpHome() {
  const nav = useNav();
  const me = useProfile();
  const unread = useNotifications().unread.length;
  const all = useJobs();
  const empty = useDidi((st) => st.demo.empty);
  const jobs = empty ? [] : all;
  const open = [...jobsIn(jobs, 'progress'), ...jobsIn(jobs, 'pending')];
  const count = (st: string) => jobs.filter((j) => jobStatus(j) === st).length;
  return (
    <Screen title="Home" variant="bare" tabRoot lightTop heroHeight={380}>
      <div className={s.home}>
        <Hero name={me.name} unread={unread} sub={me.cluster} />
        <div className={s.overlap}>
          <AttendanceCard />
        </div>
        <InView className={s.scanWrap}>
          <motion.button type="button" whileTap={TAP} className={s.scan} onClick={() => nav('/qr')}>
            <span className={s.scanIcon}>
              <QrCode aria-hidden />
            </span>
            <span className={s.scanText}>
              <strong>My QR code</strong>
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

        <section className={s.section} aria-labelledby="bo-h">
          <SectionHead id="bo-h" title="Booking overview" />
          <div className={o.overview}>
            <Link to={to('/bookings')} className={`${o.stat} ${o.statPending}`}>
              <CalendarClock aria-hidden />
              <strong className="didi-num">{count('pending')}</strong>
              <span>Pending bookings</span>
            </Link>
            <Link to={to('/bookings?tab=others')} className={`${o.stat} ${o.statDone}`}>
              <CircleCheckBig aria-hidden />
              <strong className="didi-num">{count('completed')}</strong>
              <span>Completed bookings</span>
            </Link>
          </div>
        </section>

        <section className={s.section} aria-labelledby="mb-h">
          <SectionHead id="mb-h" title="My bookings" meta={`${open.length} open`} to="/bookings" action="View all" />
          {open.length ? (
            <ul className={o.rows}>
              {open.map((j) => (
                <li key={j.id}>
                  <JobRow j={j} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState animation="records" title="No open bookings" body="Bookings assigned to you appear here." compact />
          )}
        </section>
      </div>
    </Screen>
  );
}
