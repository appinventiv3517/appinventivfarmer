import { useParams } from 'react-router-dom';
import { CalendarClock, CalendarDays, Clock, Info, LogIn, LogOut, MapPin, Navigation, Phone, Sprout, Tractor, Wheat } from 'lucide-react';
import { formatDate, formatPhone, formatTime, initials } from '@/lib/format';
import { Screen } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { EmptyState, ErrorState, Note, Skel, StatusTag } from '../../ui/Blocks';
import { Section, useLoad } from '../../ui/Kit';
import { useJobs } from '../../store';
import { SERVICE_LABEL, acres, slotRange } from '../../data/bookings';
import { farmerById } from '../../data/farmers';
import { didiOf } from '../../data/fm';
import { mapsUrl } from '../../data/lands';
import { hoursLabel, workedMinutes } from '../../data/attendance';
import { JOB_LABEL, JOB_TONE, PROCESS_TONE, jobStatus, jobTotals, openProcesses, openVisit, processStatus, workProgress, type OperatorJob } from '../../data/operator';
import { ProofTile } from '../tasks/ProofPicker';
import t from '../tasks/Tasks.module.css';
import { jobTitle } from './JobCard';
import s from './Operator.module.css';

/** Title, dates, processes and status: the top of the details and of check-in and check-out. */
export function JobHead({ j, processes }: { j: OperatorJob; processes?: boolean }) {
  const st = jobStatus(j);
  return (
    <div className={s.head}>
      <div className={s.headTop}>
        <span className={s.tile} aria-hidden>
          <Tractor />
        </span>
        <span>
          <h2>{jobTitle(j)}</h2>
          <small>Booking #{j.id}</small>
        </span>
      </div>
      <dl className={s.facts}>
        <div>
          <dt>
            <CalendarDays aria-hidden /> Booking date
          </dt>
          <dd>{formatDate(j.date, 'medium')}</dd>
        </div>
        <div>
          <dt>
            <Clock aria-hidden /> Time slot
          </dt>
          <dd>{slotRange(j)}</dd>
        </div>
        <div>
          <dt>
            <CalendarClock aria-hidden /> Due date
          </dt>
          <dd>{formatDate(j.dueDate, 'medium')}</dd>
        </div>
        {processes && (
          <div className={s.wide}>
            <dt>
              <Tractor aria-hidden /> Process assigned
            </dt>
            <dd className={s.processes}>
              {j.processes.map((p) => {
                const ps = processStatus(j, p);
                return (
                  <StatusTag key={p} tone={PROCESS_TONE[ps]}>
                    {p}: {SERVICE_LABEL[ps]}
                  </StatusTag>
                );
              })}
            </dd>
          </div>
        )}
      </dl>
      <div className={s.status}>
        <span>Status</span>
        <StatusTag tone={JOB_TONE[st]}>{JOB_LABEL[st]}</StatusTag>
      </div>
    </div>
  );
}

/** Every visit in order, with what was done on it, then the totals so far. */
function Timeline({ j }: { j: OperatorJob }) {
  const st = jobStatus(j);
  const sum = jobTotals(j);
  return (
    <div className={s.panel}>
      <ol className={s.timeline}>
        {j.visits.map((v) => (
          <li key={v.id} className={v.out ? '' : s.now}>
            <span className={s.dot} aria-hidden />
            <div>
              <strong>
                {v.out ? v.process : openProcesses(j)[0] ?? 'Visit'}
                <StatusTag tone={v.out ? 'success' : 'info'}>{v.out ? acres(v.already ? 0 : v.acres) : 'Checked in'}</StatusTag>
              </strong>
              <small>
                {formatDate(v.in, 'medium')} · {v.out ? `${v.hours} h` : `${hoursLabel(workedMinutes({ date: '', in: v.in }))} so far`}
              </small>
              <dl>
                <div>
                  <dt>Check-in</dt>
                  <dd>{formatTime(v.in)}</dd>
                </div>
                <div>
                  <dt>Check-out</dt>
                  <dd>{v.out ? formatTime(v.out) : '--:--'}</dd>
                </div>
                {v.out && (
                  <div>
                    <dt>Fuel</dt>
                    <dd>{v.fuel} L</dd>
                  </div>
                )}
                {v.bales !== undefined && (
                  <div>
                    <dt>Bales</dt>
                    <dd>{v.bales}</dd>
                  </div>
                )}
                {v.tons !== undefined && (
                  <div>
                    <dt>Stock</dt>
                    <dd>{v.tons} tons</dd>
                  </div>
                )}
              </dl>
              {v.already && <p>Already completed before this visit.</p>}
              {(v.vehicle || v.equipment) && <p>{[v.vehicle && `Tractor ${v.vehicle}`, v.equipment && `Equipment ${v.equipment}`].filter(Boolean).join(' · ')}</p>}
              {v.notes && <p>“{v.notes}”</p>}
            </div>
          </li>
        ))}
      </ol>
      <div className={s.totals}>
        <p>
          <StatusTag tone={JOB_TONE[st]}>{JOB_LABEL[st]}</StatusTag> {workProgress(j)}% of the land work done
        </p>
        <dl>
          <div>
            <dt>Time spent</dt>
            <dd>
              {sum.days} {sum.days === 1 ? 'day' : 'days'} ({sum.hours} h)
            </dd>
          </div>
          <div>
            <dt>Fuel consumed</dt>
            <dd>{sum.fuel} L</dd>
          </div>
          <div>
            <dt>Bales collected</dt>
            <dd>{sum.bales}</dd>
          </div>
          <div>
            <dt>Stock collected</dt>
            <dd>{sum.tons} tons</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

function Person({ name, id, phone }: { name: string; id: string; phone: string }) {
  return (
    <div className={s.person}>
      <span className={s.avatar} aria-hidden>
        {initials(name)}
      </span>
      <span>
        <strong>{name}</strong>
        <small className="didi-num">
          {id} · {formatPhone(phone)}
        </small>
      </span>
      <a href={`tel:${phone}`} aria-label={`Call ${name}`}>
        <Phone aria-hidden />
      </a>
    </div>
  );
}

/** One assigned booking, as the Farm Operator sees it. */
export default function OpBookingDetail() {
  const { id = '' } = useParams();
  const j = useJobs().find((x) => x.id === id);
  const load = useLoad(`job-${id}`);
  if (!j)
    return (
      <Screen title="Booking details" backTo="/bookings">
        <EmptyState animation="search" title="Booking not found" body={`Booking #${id} isn’t assigned to you.`} action={<Button to="/bookings">See all bookings</Button>} />
      </Screen>
    );
  const f = farmerById(j.farmerId);
  const kd = didiOf(f);
  const st = jobStatus(j);
  const geo = f?.lands.find((l) => l.name === j.landName)?.geo;
  const place = f ? [f.address, f.village, f.mandal, f.district, f.state, f.pincode].filter(Boolean).join(', ') : '';
  const photos = j.visits.flatMap((v) => v.photos.map((p) => ({ ...p, id: `${v.id}-${p.id}` })));
  const working = openVisit(j);
  return (
    <Screen
      title="Booking details"
      backTo="/bookings"
      footer={
        st === 'pending' || st === 'in_progress' ? (
          <Button size="lg" block icon={working ? <LogOut aria-hidden /> : <LogIn aria-hidden />} to={`/bookings/${j.id}/visit`}>
            {working ? 'Proceed to check-out' : 'Proceed to check-in'}
          </Button>
        ) : undefined
      }
    >
      {load.status === 'loading' ? (
        <div className={s.detail} aria-busy="true" aria-label="Loading booking">
          <Skel h={280} r="var(--r-xl)" />
          <Skel h={220} r="var(--r-xl)" />
        </div>
      ) : load.status === 'error' ? (
        <ErrorState error={load.error} onRetry={load.retry} />
      ) : (
        <div className={s.detail}>
          <JobHead j={j} processes />
          {st === 'cancel_requested' && (
            <Note tone="warning" icon={<Info aria-hidden />} title="The farmer asked to cancel">
              Don’t visit until Kisani Urjaa decides.
            </Note>
          )}
          {j.visits.length > 0 && (
            <>
              <Section title="Progress timeline" id="pt">
                <Timeline j={j} />
              </Section>
              <Section title={`Photos · ${photos.length}`} id="ph">
                {photos.length ? (
                  <ul className={t.proofGrid}>
                    {photos.map((p) => (
                      <li key={p.id}>
                        <ProofTile proof={p} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={s.none}>No photos added yet.</p>
                )}
              </Section>
            </>
          )}
          <Section title="Booking details" id="bd">
            <div className={s.dates}>
              <span>
                <Sprout aria-hidden />
                <small>Sowing date</small>
                <strong>{formatDate(j.sowingDate, 'medium')}</strong>
              </span>
              <span>
                <Wheat aria-hidden />
                <small>Harvest date</small>
                <strong>{formatDate(j.harvestDate, 'medium')}</strong>
              </span>
            </div>
            <p className={s.size}>
              Booked land size <strong>{acres(j.acres)}</strong>
            </p>
          </Section>
          {f && (
            <Section
              title="Land address details"
              id="la"
              aside={
                <a className={s.mapLink} href={mapsUrl(geo ?? place)} target="_blank" rel="noreferrer">
                  <Navigation aria-hidden /> Open in map
                </a>
              }
            >
              <dl className={`${s.panel} ${s.facts}`}>
                <div className={s.wide}>
                  <dt>
                    <MapPin aria-hidden /> Complete address
                  </dt>
                  <dd>{[j.landName, f.address].filter(Boolean).join(', ')}</dd>
                </div>
                {[
                  ['State', f.state],
                  ['Mandal', f.mandal],
                  ['District', f.district],
                  ['Village', f.village],
                  ['Pincode', f.pincode],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v || '—'}</dd>
                  </div>
                ))}
              </dl>
            </Section>
          )}
          {f && (
            <Section title="Farmer information" id="fi">
              <Person name={f.name} id={f.id} phone={f.phone} />
            </Section>
          )}
          <Section title="Kisani Didi information" id="ki">
            <Person name={kd.name} id={kd.id} phone={kd.phone} />
          </Section>
        </div>
      )}
    </Screen>
  );
}
