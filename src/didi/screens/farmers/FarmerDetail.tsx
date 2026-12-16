import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronRight, ClipboardList, Circle, MapPin, MapPinned, MapPinOff, MessageCircle, PenLine, Phone, Sprout, Tractor } from 'lucide-react';
import { formatDate, formatPhone, initials } from '@/lib/format';
import { SectionTabs } from '@/d3/ui/Controls';
import { SWAP } from '@/d3/motion/tokens';
import { Screen } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { EmptyState, ErrorState, Skel, StatusTag } from '../../ui/Blocks';
import { Facts, Ring, Section, useLoad } from '../../ui/Kit';
import { PROFILE_STEPS, VERIFY_LABEL, VERIFY_TONE, completion, farmerById, type FarmerLand } from '../../data/farmers';
import { BOOKING_LABEL, BOOKING_TONE, bookingsFor } from '../../data/bookings';
import { useAccount, useDidi, useFarmerVerification, useLands } from '../../store';
import { MANAGED_DIDIS } from '../../data/fm';
import { LAND_STATUS, LAND_STATUS_LABEL, LAND_STATUS_TONE, NO_CROP, NO_LAND_FILTER, filterLands, landStatus, type LandFilter, type LandStatus } from '../../data/lands';
import { FilterButton, FilterChip, FilterGroup, FilterSheet } from '../../ui/Filters';
import { MultiPickField } from '../../ui/PickField';
import { STEPS, isComplete, submittedCount } from '../../data/collection';
import { CycleProgress, StepGrid } from '../collection/parts';
import cs from '../collection/Collection.module.css';
import { to } from '../../paths';
import { VerifyCard } from './VerifyCard';
import s from './Farmers.module.css';

type Tab = 'overview' | 'land' | 'address';

function LandCard({ land, farmerId }: { land: FarmerLand; farmerId: string }) {
  const st = landStatus(land);
  return (
    <article className={s.land}>
      <div className={s.landBody}>
        <div className={s.landTop}>
          <strong>{land.name}</strong>
          <StatusTag tone={LAND_STATUS_TONE[st]} icon={st === 'none' ? <MapPinOff aria-hidden /> : <MapPin aria-hidden />}>
            {LAND_STATUS_LABEL[st]}
          </StatusTag>
        </div>
        <Facts
          items={[
            { label: 'Area', value: `${land.areaAcres} acres` },
            { label: 'Ownership', value: land.ownership },
            { label: 'Crop', value: land.crop ? `${land.crop.name} · ${land.crop.season}` : 'Not recorded' },
            ...(land.geo ? [{ label: 'Location', value: <span className="didi-num">{land.geo.lat.toFixed(4)}° N, {land.geo.lng.toFixed(4)}° E</span> }, { label: st === 'fenced' ? 'Geo-fenced on' : 'Geo-tagged on', value: formatDate(land.geo.taggedOn, 'medium') }] : []),
          ]}
        />
        <div className={s.landAction}>
          <Button size="sm" variant={st === 'fenced' ? 'secondary' : 'primary'} icon={st === 'fenced' ? <PenLine aria-hidden /> : <MapPinned aria-hidden />} to={`/farmers/${farmerId}/lands/tag?land=${land.id}`}>
            {st === 'fenced' ? 'Redraw boundary' : st === 'tagged' ? 'Draw land boundary' : 'Tag this land'}
          </Button>
        </div>
      </div>
    </article>
  );
}

/** Geo-tag land summary on the farmer overview, as in the design: counts by status and Tag now. */
function TagSummary({ lands, farmerId }: { lands: FarmerLand[]; farmerId: string }) {
  const n = (st: LandStatus) => lands.filter((l) => landStatus(l) === st).length;
  const pending = n('none') + n('tagged');
  return (
    <div className={s.tagCard}>
      <div className={s.tagTop}>
        <span>
          <strong>Geo-tag land</strong>
          <small>{lands.length ? (pending ? `${pending} of ${lands.length} still to geo-fence` : 'All land is geo-fenced') : 'No land registered yet'}</small>
        </span>
        {lands.length > 0 && (
          <Button size="sm" variant={pending ? 'primary' : 'secondary'} icon={<MapPinned aria-hidden />} to={`/farmers/${farmerId}/lands/tag`}>
            {pending ? 'Tag now' : 'View map'}
          </Button>
        )}
      </div>
      {lands.length > 0 && (
        <ul className={s.tagCounts}>
          {LAND_STATUS.map((st) => (
            <li key={st} className={s[`tc_${st}`]}>
              <span className={s.tcDot} aria-hidden />
              <small>{LAND_STATUS_LABEL[st]}</small>
              <strong className="didi-num">{n(st)}</strong>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function FarmerDetail() {
  // The Farm Manager also sees which Kisani Didi onboarded the farmer (the demo cluster's farmers are all hers).
  const onboardedBy = useAccount() === 'farm-manager' ? MANAGED_DIDIS[0] : undefined;
  const { id = '' } = useParams();
  const f = farmerById(id);
  const [params, setParams] = useSearchParams();
  const tab = (['overview', 'land', 'address'].includes(params.get('tab') ?? '') ? params.get('tab') : 'overview') as Tab;
  const load = useLoad(`farmer-${id}`);
  const verification = useFarmerVerification(f);
  const allCycles = useDidi((st) => st.collection);
  const lands = useLands(f);
  const [landFilter, setLandFilter] = useState<LandFilter>(NO_LAND_FILTER);
  const [filterOpen, setFilterOpen] = useState(false);

  if (!f)
    return (
      <Screen title="Farmer" backTo="/farmers">
        <EmptyState animation="search" title="Farmer not found" body={`No farmer with ID ${id} is registered in your cluster.`} action={<Button to="/farmers">See all farmers</Button>} />
      </Screen>
    );
  const pct = completion(f);
  const crops = f.lands.filter((l) => l.crop).map((l) => ({ ...l.crop!, land: l.name, acres: l.areaAcres }));
  const acres = f.lands.reduce((a, l) => a + l.areaAcres, 0);
  const bookings = bookingsFor(f.id);
  const cycles = allCycles.filter((c) => c.farmerId === f.id).sort((a, b) => b.no - a.no);
  const current = cycles.find((c) => !isComplete(c)) ?? cycles[0];
  const tagged = lands.filter((l) => l.geo);
  const shownLands = filterLands(lands, landFilter);
  const landCrops = [...new Set(lands.map((l) => l.crop?.name ?? NO_CROP))].sort((a, b) => (a === NO_CROP ? 1 : b === NO_CROP ? -1 : a.localeCompare(b)));
  const nLandFilters = (landFilter.status !== 'all' ? 1 : 0) + (landFilter.crops.length ? 1 : 0);

  return (
    <Screen
      title={f.name}
      backTo="/farmers"
      footer={
        <Button size="lg" block icon={<ClipboardList aria-hidden />} to={`/farmers/${f.id}/collection`}>
          Data collection forms
        </Button>
      }
    >
      {load.status === 'loading' ? (
        <div className={s.detail} aria-busy="true" aria-label="Loading farmer">
          <Skel h={168} r="var(--r-xl)" />
          <Skel h={44} r="var(--r-pill)" />
          <Skel h={220} r="var(--r-xl)" />
        </div>
      ) : load.status === 'error' ? (
        <ErrorState error={load.error} onRetry={load.retry} />
      ) : (
        <div className={s.detail}>
          <motion.header className={s.head} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div className={s.headTop}>
              <span className={s.bigAvatar} aria-hidden>
                {initials(f.name)}
              </span>
              <div className={s.headText}>
                <h2>{f.name}</h2>
                <span className={s.headSub}>
                  <span className={s.id}>{f.id}</span> · {f.village === f.mandal ? f.village : `${f.village}, ${f.mandal}`}
                </span>
              </div>
            </div>
            <div className={s.headTags}>
              {verification && <StatusTag tone={VERIFY_TONE[verification.status]}>{VERIFY_LABEL[verification.status]}</StatusTag>}
              <span>Registered {formatDate(f.registeredOn, 'medium')}</span>
            </div>
            <div className={s.headContact}>
              <span className={s.phone}>
                <Phone aria-hidden /> {formatPhone(f.phone)}
              </span>
              <a className={`${s.roundBtn} ${s.roundGhost}`} href={`https://wa.me/91${f.phone}`} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${f.name}`}>
                <MessageCircle aria-hidden />
              </a>
              <a className={s.roundBtn} href={`tel:${f.phone}`} aria-label={`Call ${f.name}`}>
                <Phone aria-hidden />
              </a>
            </div>
          </motion.header>

          <SectionTabs
            label="Farmer details"
            size="md"
            value={tab}
            onChange={(v) => setParams(v === 'overview' ? {} : { tab: v }, { replace: true })}
            items={[
              { value: 'overview', label: 'Overview' },
              { value: 'land', label: 'Land & crops', count: f.lands.length },
              { value: 'address', label: 'Address' },
            ]}
          />

          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={tab} {...SWAP} className={s.tabBody}>
              {tab === 'overview' && (
                <>
                  <VerifyCard f={f} />
                  <TagSummary lands={lands} farmerId={f.id} />
                  <Section title="Data collection" id="dc">
                    {current ? (
                      <Link to={to(`/farmers/${f.id}/collection/${current.id}`)} className={cs.cycle} style={{ color: 'inherit', textDecoration: 'none' }}>
                        <CycleProgress cycle={current} />
                        <StepGrid cycle={current} />
                        <span className={cs.stepMeta}>
                          {cycles.length} {cycles.length === 1 ? 'cycle' : 'cycles'} · {submittedCount(current)} of {STEPS.length} forms in cycle {current.no}
                        </span>
                      </Link>
                    ) : (
                      <EmptyState animation="records" title="No form cycles yet" body="Use Data collection forms below to start the first one." compact />
                    )}
                  </Section>
                  <Section title="Profile completion" id="pc">
                    <div className={s.completion}>
                      <Ring value={pct} size={76} stroke={7} label={`Profile ${pct}% complete`} tone={pct === 100 ? 'green' : 'clay'} />
                      <ul className={s.steps}>
                        {PROFILE_STEPS.map((st) => (
                          <li key={st.key} className={f.steps[st.key] ? s.stepDone : ''}>
                            {f.steps[st.key] ? <Check aria-hidden /> : <Circle aria-hidden />}
                            {st.label}
                            <span className="sr-only">{f.steps[st.key] ? 'done' : 'to do'}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </Section>
                  <Section title="Personal details" id="pd">
                    <Facts
                      items={[
                        { label: 'Farmer ID', value: f.id },
                        { label: 'Phone', value: formatPhone(f.phone) },
                        { label: 'Gender', value: f.gender },
                        { label: 'Age', value: f.age ? `${f.age} years` : '' },
                        { label: 'Registered land', value: f.lands.length ? `${f.lands.length} ${f.lands.length === 1 ? 'plot' : 'plots'} · ${acres} acres` : 'None yet' },
                        { label: 'Registered on', value: formatDate(f.registeredOn, 'medium') },
                        { label: 'Verification', value: verification ? VERIFY_LABEL[verification.status] : '—' },
                        ...(f.onboardedBy ? [{ label: 'Onboarded by', value: f.onboardedBy }] : onboardedBy ? [{ label: 'Onboarded by', value: `${onboardedBy.name} (${onboardedBy.id})` }] : []),
                      ]}
                    />
                  </Section>
                  <Section title="Active crops" id="ac">
                    {crops.length ? (
                      <ul className={s.crops}>
                        {crops.map((c) => (
                          <li key={c.land}>
                            <Sprout aria-hidden />
                            <span>
                              <strong>{c.name}</strong>
                              <small>
                                {c.season} · {c.land}, {c.acres} acres · sown {formatDate(c.sown, 'short')}
                              </small>
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <EmptyState animation="sprout" title="No active crops" body="Crops are added from the farmer’s land records." compact />
                    )}
                  </Section>
                  {bookings.length > 0 && (
                    <Section title="Bookings" id="bk">
                      <ul className={s.bookings}>
                        {bookings.map((b) => (
                          <li key={b.id}>
                            <Link to={to(`/bookings/${b.id}`)} className={s.bookingRow}>
                              <Tractor aria-hidden />
                              <span>
                                <strong>
                                  #{b.id} · {b.landName}
                                </strong>
                                <small>Visit {formatDate(b.date, 'medium')}</small>
                                <span>
                                  <StatusTag tone={BOOKING_TONE[b.status]}>{BOOKING_LABEL[b.status]}</StatusTag>
                                </span>
                              </span>
                              <ChevronRight aria-hidden className={s.rowChev} />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </Section>
                  )}
                </>
              )}
              {tab === 'land' && (
                <Section title="Registered land" id="rl" aside={lands.length > 0 ? <span className={s.landTools}><FilterButton count={nLandFilters} onClick={() => setFilterOpen(true)} /></span> : undefined}>
                  {!lands.length ? (
                    <EmptyState animation="pin" title="No land registered" body="Add land on your next visit to this farmer." compact />
                  ) : shownLands.length ? (
                    <div className={s.landList}>
                      {shownLands.map((l) => (
                        <LandCard key={l.id} land={l} farmerId={f.id} />
                      ))}
                    </div>
                  ) : (
                    <EmptyState animation="search" title="No land matches" body="Try another status or crop." action={<Button variant="secondary" onClick={() => setLandFilter(NO_LAND_FILTER)}>Clear filters</Button>} compact />
                  )}
                  <FilterSheet open={filterOpen} onClose={() => setFilterOpen(false)} title="Filter land" value={landFilter} empty={NO_LAND_FILTER} onApply={setLandFilter}>
                    {(d, set) => (
                      <>
                        <FilterGroup label="Status">
                          <FilterChip on={d.status === 'all'} onClick={() => set({ ...d, status: 'all' })}>
                            All
                          </FilterChip>
                          {LAND_STATUS.map((st) => (
                            <FilterChip key={st} on={d.status === st} onClick={() => set({ ...d, status: st })} count={lands.filter((l) => landStatus(l) === st).length}>
                              {LAND_STATUS_LABEL[st]}
                            </FilterChip>
                          ))}
                        </FilterGroup>
                        <FilterGroup label="Crop" block>
                          <MultiPickField label="Crop" hideLabel noun="crops" allLabel="All crops" value={d.crops} onChange={(v) => set({ ...d, crops: v })} options={landCrops.map((c) => ({ value: c, label: c === NO_CROP ? 'No crop recorded' : c, meta: `${lands.filter((l) => (l.crop?.name ?? NO_CROP) === c).length} land` }))} emptyText="No crop found" />
                        </FilterGroup>
                      </>
                    )}
                  </FilterSheet>
                </Section>
              )}
              {tab === 'address' && (
                <>
                <Section title="Address" id="ad">
                  <Facts
                    items={[
                      { label: 'Address', value: f.address },
                      { label: 'Village', value: f.village },
                      { label: 'Mandal', value: f.mandal },
                      { label: 'District', value: f.district },
                      { label: 'State', value: f.state },
                      { label: 'Pincode', value: f.pincode },
                    ]}
                  />
                </Section>
                <Section title="Location" id="lc">
                  {tagged.length ? (
                    <Facts
                      items={tagged.map((l) => ({ label: l.name, value: <span className="didi-num">{l.geo!.lat.toFixed(4)}° N, {l.geo!.lng.toFixed(4)}° E</span> }))}
                    />
                  ) : (
                    <EmptyState animation="pin" title="No geo-tagged land" body="Geo-tag the farmer’s land on your next visit to record its location." compact />
                  )}
                </Section>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </Screen>
  );
}
