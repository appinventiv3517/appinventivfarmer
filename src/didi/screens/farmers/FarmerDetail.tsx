import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, ClipboardList, LandPlot, MapPin, MapPinOff, MessageCircle, Phone, Tractor } from 'lucide-react';
import { formatDate, formatPhone, initials } from '@/lib/format';
import { SectionTabs } from '@/d3/ui/Controls';
import { SWAP } from '@/d3/motion/tokens';
import { Screen } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { EmptyState, ErrorState, Skel, StatusTag } from '../../ui/Blocks';
import { Facts, Section, useLoad } from '../../ui/Kit';
import { VERIFY_LABEL, VERIFY_TONE, completion, farmerById, totalAcres, type FarmerLand } from '../../data/farmers';
import { BOOKING_LABEL, BOOKING_TONE, acres } from '../../data/bookings';
import { useAccount, useBookings, useDidi, useFarmerVerification, useLands } from '../../store';
import { didiOf } from '../../data/fm';
import { LAND_STATUS, LAND_STATUS_LABEL, LAND_STATUS_TONE, NO_CROP, NO_LAND_FILTER, cropNames, filterLands, landStatus, mapsUrl, type LandFilter } from '../../data/lands';
import { FilterButton, FilterChip, FilterGroup, FilterSheet } from '../../ui/Filters';
import { MultiPickField } from '../../ui/PickField';
import { STEPS, isComplete, submittedCount } from '../../data/collection';
import { CycleProgress, StepGrid } from '../collection/parts';
import cs from '../collection/Collection.module.css';
import { to } from '../../paths';
import { VerifyCard } from './VerifyCard';
import s from './Farmers.module.css';

type Tab = 'overview' | 'land' | 'address';

/** Who recorded the plot's area, one after the other. Collapsed until tapped. */
function AreaHistory({ log }: { log: NonNullable<FarmerLand['areaLog']> }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={s.areaLog}>
      <button type="button" className={s.areaToggle} aria-expanded={open} onClick={() => setOpen(!open)}>
        Area history
        <span aria-hidden>{open ? '−' : '+'}</span>
      </button>
      {open && (
        <ul className={s.areaRows}>
          {log.map((x, i) => (
            <li key={x.by} className={i === log.length - 1 ? s.areaNow : ''}>
              <span>{i === log.length - 1 ? `${x.by} · Current` : x.by}</span>
              <span>{x.acres} acres</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function LandCard({ land, farmerId, village, canTag }: { land: FarmerLand; farmerId: string; village: string; canTag: boolean }) {
  const st = landStatus(land);
  const names = cropNames(land);
  const total = land.activeCrops ?? names.length;
  const maps = land.geo && mapsUrl(land.geo);
  return (
    <article className={s.land}>
      <div className={s.landBody}>
        <div className={s.landTop}>
          <strong>{land.name}</strong>
          <StatusTag tone={LAND_STATUS_TONE[st]} icon={st === 'none' ? <MapPinOff aria-hidden /> : <MapPin aria-hidden />}>
            {LAND_STATUS_LABEL[st]}
          </StatusTag>
        </div>
        {land.areaLog && (
          <div className={s.areaBlock}>
            <Facts items={[{ label: 'Current area', value: `${land.areaLog[land.areaLog.length - 1].acres} acres` }]} />
            <AreaHistory log={land.areaLog} />
          </div>
        )}
        <Facts
          items={[
            ...(land.areaLog ? [] : [{ label: 'Area', value: `${land.areaAcres} acres` }]),
            { label: 'Ownership', value: land.ownership },
            {
              label: 'Crops',
              value: !land.crop ? (
                'Not recorded'
              ) : total > 1 ? (
                <Link to={to(`/farmers/${farmerId}/lands/${land.id}/crops`)} className={s.cropsLink}>
                  <strong>{total} active crops ›</strong>
                  <small>
                    {names.slice(0, 2).join(', ')}
                    {total > 2 && ` +${total - 2} more`}
                  </small>
                </Link>
              ) : (
                <span className={s.cropsOne}>
                  <strong>1 crop</strong>
                  <small>
                    {land.crop.name} · {land.crop.season}
                  </small>
                </span>
              ),
            },
            ...(land.geo
              ? [
                  {
                    label: 'Location',
                    value: (
                      <a className={s.placeLink} href={maps} target="_blank" rel="noreferrer">
                        {land.place ?? `${land.name}, ${village}`}
                      </a>
                    ),
                  },
                  { label: st === 'fenced' ? 'Geo-fenced on' : 'Geo-tagged on', value: formatDate(land.geo.taggedOn, 'medium') },
                ]
              : []),
          ]}
        />
        <div className={s.landAction}>
          {maps && (
            <Button size="sm" variant="secondary" icon={<MapPin aria-hidden />} href={maps}>
              View on Map
            </Button>
          )}
          {/* A Kisani Didi tags land until it is geo-fenced; the Farm Manager only views it. */}
          {canTag && st !== 'fenced' && (
            <Button size="sm" to={`/farmers/${farmerId}/lands/tag?land=${land.id}`}>
              Geo-Tag/Geo - Fence Land
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

export default function FarmerDetail() {
  const fm = useAccount() === 'farm-manager';
  const { id = '' } = useParams();
  const f = farmerById(id);
  // The Farm Manager also sees which Kisani Didi onboarded the farmer.
  const onboardedBy = fm ? didiOf(f) : undefined;
  const [params, setParams] = useSearchParams();
  const tab = (['overview', 'land', 'address'].includes(params.get('tab') ?? '') ? params.get('tab') : 'overview') as Tab;
  const load = useLoad(`farmer-${id}`);
  const verification = useFarmerVerification(f);
  const allCycles = useDidi((st) => st.collection);
  const lands = useLands(f);
  const allBookings = useBookings();
  const [landFilter, setLandFilter] = useState<LandFilter>(NO_LAND_FILTER);
  const [filterOpen, setFilterOpen] = useState(false);

  if (!f)
    return (
      <Screen title="Farmer" backTo="/farmers">
        <EmptyState animation="search" title="Farmer not found" body={`No farmer with ID ${id} is registered in your cluster.`} action={<Button to="/farmers">See all farmers</Button>} />
      </Screen>
    );
  const pct = completion(f);
  const bookings = allBookings.filter((b) => b.farmerId === f.id);
  const cycles = allCycles.filter((c) => c.farmerId === f.id).sort((a, b) => b.no - a.no);
  const current = cycles.find((c) => !isComplete(c)) ?? cycles[0];
  const shownLands = filterLands(lands, landFilter);
  const landCrops = [...new Set(lands.flatMap((l) => (l.crop ? cropNames(l) : [NO_CROP])))].sort((a, b) => (a === NO_CROP ? 1 : b === NO_CROP ? -1 : a.localeCompare(b)));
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
              <span className={`${s.pct} ${pct === 100 ? s.pctDone : ''}`} aria-label={`Profile ${pct}% complete`}>
                {pct}%
              </span>
            </div>
            <p className={s.totalLand}>
              <LandPlot aria-hidden />
              <span>Total land</span>
              <strong>{f.lands.length ? `${acres(totalAcres(f.lands))} · ${f.lands.length} ${f.lands.length === 1 ? 'plot' : 'plots'}` : 'None yet'}</strong>
            </p>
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
                  <Section title="Personal details" id="pd">
                    <Facts
                      items={[
                        { label: 'Farmer ID', value: f.id },
                        { label: 'Phone', value: formatPhone(f.phone) },
                        { label: 'Gender', value: f.gender },
                        { label: 'Age', value: f.age ? `${f.age} years` : '' },
                        { label: 'Registered on', value: formatDate(f.registeredOn, 'medium') },
                        { label: 'Verification', value: verification ? VERIFY_LABEL[verification.status] : '—' },
                        ...(f.onboardedBy ? [{ label: 'Onboarded by', value: f.onboardedBy }] : onboardedBy ? [{ label: 'Onboarded by', value: `${onboardedBy.name} (${onboardedBy.id})` }] : []),
                      ]}
                    />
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
                        <LandCard key={l.id} land={l} farmerId={f.id} village={f.village} canTag={!fm} />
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
                          <MultiPickField label="Crop" hideLabel noun="crops" allLabel="All crops" value={d.crops} onChange={(v) => set({ ...d, crops: v })} options={landCrops.map((c) => ({ value: c, label: c === NO_CROP ? 'No crop recorded' : c, meta: `${filterLands(lands, { status: 'all', crops: [c] }).length} land` }))} emptyText="No crop found" />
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
                <div className={s.addressMap}>
                  <Button size="sm" variant="secondary" icon={<MapPin aria-hidden />} href={mapsUrl(`${f.address}, ${f.district}, ${f.state} ${f.pincode}`)}>
                    View on Map
                  </Button>
                </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </Screen>
  );
}
