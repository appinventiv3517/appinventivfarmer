import { useMemo, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, useTransform } from 'framer-motion';
import { ArrowUpRight, Bell, BellRing, CalendarCheck, ChevronRight, ClipboardList, Lock, Mic, Package, Phone, QrCode, ShieldAlert, Plus, UserRoundSearch } from 'lucide-react';
import { LanguageIcon } from '../../ui/LanguageIcon';
import { LANGUAGE_NAMES, useStore } from '@/services/store';
import { eventStatus } from '@/data/events';
import { cycleProgress } from '@/data/forms';
import { KISANI_DIDI } from '@/data/people';
import { dayPart, useHomeT, type QuickKey, type VoiceIntent } from '@/i18n/home';
import { LanguagePicker } from '@/components/home/LanguageSwitch';
import { VoicePanel } from '@/components/home/VoicePanel';
import { WhatsAppIcon, didiWhatsAppUrl } from '@/components/home/WhatsApp';
import { useHomeData } from '@/components/home/useHomeData';
import markUrl from '@/assets/brand/kisani-urjaa-mark.webp';
import { Screen, useScreenScroll } from '../../layout/Screen';
import { Photo } from '../../photo/Photo';
import { RevealText, InView } from '../../motion/Reveal';
import { Button, IconButton } from '../../ui/Button';
import { Segments, SectionHead, Skel } from '../../ui/Blocks';
import { Sheet } from '../../ui/Sheet';
import { CoverStory, EventPoster, FieldTile, StoryRow } from '../../content/Cards';
import { KD_CONTACT, SUPPORT_CONTACT, useMyDidi, useUI } from '../../providers';
import { useNav } from '../../nav';
import { to } from '../../paths';
import { WeatherPanel, WeatherSheet } from './Weather';
import { visibleLands } from '../../content/lands';
import s from './Home.module.css';
import cardS from '../../content/Cards.module.css';
import { TAP } from '../../motion/tokens';

/** Hero photograph follows the time of day (and the rain). */
/** Home header: a real Kisani Urjaa field visit (client photo). */
function heroSlot(_rainy: boolean) {
  return 'kisani-field-visit';
}

function Hero({ slot, greeting, unread, village, t, onLang }: { slot: string; greeting: string; unread: number; village: string; t: ReturnType<typeof useHomeT>; onLang: () => void }) {
  const scrollY = useScreenScroll();
  const y = useTransform(scrollY, [0, 420], [0, 140]);
  const textY = useTransform(scrollY, [0, 260], [0, -40]);
  const fade = useTransform(scrollY, [0, 220], [1, 0]);
  const date = useMemo(() => new Intl.DateTimeFormat(t.locale, { weekday: 'long', numberingSystem: 'latn' } as Intl.DateTimeFormatOptions).format(new Date()), [t.locale]);
  return (
    <header className={s.hero}>
      <motion.div className={s.heroMedia} style={{ y }}>
        <Photo id={slot} ratio="fill" shade="full" priority label="hero" />
      </motion.div>
      <div className={s.heroTop}>
        <Link to={to('/account/about')} className={s.brand} aria-label="About Kisani Urjaa">
          <img src={markUrl} alt="" />
        </Link>
        <div className={s.heroActions}>
          <IconButton label={t.notifications} variant="glass" to="/notifications" badge={unread}>
            <Bell />
          </IconButton>
          <IconButton label={t.languagePicker.current(LANGUAGE_NAMES[t.lang])} variant="glass" onClick={onLang} aria-haspopup="dialog">
            <LanguageIcon />
          </IconButton>
        </div>
      </div>
      <motion.div className={s.heroText} style={{ y: textY, opacity: fade }}>
        <p className={s.dateline}>
          <span>{t.today}</span> {date} · {village}
        </p>
        <RevealText key={greeting} text={greeting} className={s.hello} delay={0.25} />
      </motion.div>
    </header>
  );
}

export default function Home() {
  const nav = useNav();
  const t = useHomeT();
  const { openContact, requireVerified } = useUI();
  const didi = useMyDidi();
  const profile = useStore((st) => st.profile);
  const d = useHomeData();
  const { verified, unread, weather, content } = d;
  const lands = { ...d.lands, data: d.lands.data && visibleLands(d.lands.data) };
  const location = useLocation();
  // Coming back from a day's weather page reopens Weather details.
  const [wxOpen, setWxOpen] = useState(() => !!(location.state as { wx?: boolean } | null)?.wx);
  const openDay = (date: string) => {
    nav('/home', { replace: true, state: { wx: true } });
    nav(`/weather/${date}`);
  };
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [cropsOpen, setCropsOpen] = useState(false);

  const firstName = profile.name.split(' ')[0];
  const rainy = !!weather.data && weather.data.current.code >= 51;
  const slot = useMemo(() => heroSlot(rainy), [rainy]);
  const next = d.nextEvent;
  const live = !!next && eventStatus(next) === 'live';
  const news = (content.data ?? []).filter((c) => c.kind === 'news');
  const lead = news.find((n) => n.featured) ?? news[0];
  const restNews = news.filter((n) => n.id !== lead?.id);

  const go = (path: string, needsVerified = false, reason = t.verifyReasonOrder) => {
    if (needsVerified && !verified) requireVerified(reason, () => nav(path));
    else nav(path);
  };
  const cycles = d.forms.data ?? [];
  // One crop opens its record straight away; several crops ask which one first.
  const openRecords = () => (cycles.length > 1 ? setCropsOpen(true) : nav(d.activeCycle ? `/forms/${d.activeCycle.id}` : '/forms'));
  const recordsTo = d.activeCycle ? `/forms/${d.activeCycle.id}` : '/forms';

  const quick: { key: QuickKey; icon: ReactNode; stat: string; onTap: () => void; locked?: boolean; extra?: ReactNode; badge?: number }[] = [
    {
      key: 'records',
      icon: <ClipboardList aria-hidden />,
      stat:
        cycles.length > 1
          ? cycles.map((c) => t.crop(c.crop.name)).join(' · ')
          : d.cycle && d.activeCycle
            ? `${t.crop(d.activeCycle.crop.name)} · ${t.quickHint.records(d.cycle.done, d.cycle.total)}`
            : d.forms.status === 'loading'
              ? '…'
              : d.forms.status === 'error'
                ? t.quickHint.unknown
                : t.quickHint.noRecords,
      onTap: openRecords,
      extra: cycles.length <= 1 && d.cycle && <Segments done={d.cycle.done} total={d.cycle.total} label={t.quickHint.records(d.cycle.done, d.cycle.total)} />,
    },
    {
      key: 'order',
      icon: verified ? <Package aria-hidden /> : <Lock aria-hidden />,
      stat: !verified ? t.quickHint.verify : d.orders.status === 'loading' ? '…' : d.orders.status === 'error' ? t.quickHint.unknown : d.pendingOrders ? t.quickHint.pending(d.pendingOrders) : t.quickHint.upToDate,
      onTap: () => go('/orders/fom/new', true, t.verifyReasonOrder),
      locked: !verified,
    },
    {
      key: 'bookings',
      icon: verified ? <CalendarCheck aria-hidden /> : <Lock aria-hidden />,
      stat: !verified ? t.quickHint.verify : d.bookings.status === 'loading' ? '…' : d.bookings.status === 'error' ? t.quickHint.unknown : d.pendingBookings ? t.quickHint.pending(d.pendingBookings) : t.quickHint.upToDate,
      onTap: () => go('/orders?tab=bookings', true, t.verifyReasonBooking),
      locked: !verified,
    },
    {
      key: 'updates',
      icon: <BellRing aria-hidden />,
      stat: unread ? t.quickHint.unread(unread) : t.quickHint.noUpdates,
      onTap: () => nav('/notifications'),
      badge: unread,
    },
  ];

  const afterVoice = (fn: () => void) => {
    setVoiceOpen(false);
    setTimeout(fn, 300);
  };
  const onIntent = (intent: VoiceIntent) =>
    afterVoice(() => {
      if (intent === 'weather') setWxOpen(true);
      else if (intent === 'records') nav(recordsTo);
      else if (intent === 'order') go('/orders/fom/new', true, t.verifyReasonOrder);
      else if (intent === 'bookings') go('/orders?tab=bookings', true, t.verifyReasonBooking);
      else if (intent === 'fields') nav('/lands');
      else nav('/notifications');
    });

  return (
    <Screen title="Home" variant="bare" tabRoot lightTop heroHeight={420}>
      <div className={`${s.tokens} ${s.home}`} lang={t.contentLang}>
        <Hero slot={slot} greeting={t.greeting(dayPart(), firstName)} unread={unread} village={profile.village} t={t} onLang={() => setLangOpen(true)} />

        <div className={s.instrument}>
          <WeatherPanel weather={weather.data} loading={weather.status === 'loading'} onOpen={() => setWxOpen(true)} onRetry={weather.refetch} t={t} />
        </div>

        <InView className={s.qrWrap}>
          <motion.button type="button" whileTap={TAP} className={s.qr} onClick={() => nav('/qr')}>
            <span className={s.qrIcon} aria-hidden>
              <QrCode />
            </span>
            <span className={s.qrText}>My QR code</span>
            <ChevronRight aria-hidden className={s.qrArrow} />
          </motion.button>
        </InView>

        {!verified && (
          <InView className={s.verify}>
            <ShieldAlert aria-hidden className={s.verifyIcon} />
            <div className={s.verifyText}>
              <strong>{t.verifyTitle}</strong>
              <span>{t.verifyBody}</span>
              <div className={s.verifyActions}>
                <Button size="sm" onClick={() => nav('/account/verify')}>
                  {t.verifyNow}
                </Button>
                <Button size="sm" variant="ghost" icon={<Phone aria-hidden />} onClick={() => openContact(didi ? KD_CONTACT : SUPPORT_CONTACT)}>
                  {didi ? t.askDidi : t.contactSupport}
                </Button>
              </div>
            </div>
          </InView>
        )}

        <section className={s.section} aria-labelledby="quick-h">
          <SectionHead id="quick-h" title={t.quickTitle} />
          <ul className={s.quickGrid}>
            {quick.map((q) => (
              <li key={q.key}>
                <motion.button type="button" whileTap={TAP} className={s.quickTile} onClick={q.onTap}>
                  <span className={s.quickTop}>
                    <span className={s.quickIcon}>{q.icon}</span>
                    {q.badge ? <span className={s.quickBadge}>{q.badge > 9 ? '9+' : q.badge}</span> : <ChevronRight aria-hidden className={s.quickArrow} />}
                  </span>
                  <span className={s.quickTitle}>{t.quick[q.key]}</span>
                  <span className={`${s.quickStat} ${q.locked ? s.quickLocked : ''}`}>{q.stat}</span>
                  {q.extra}
                </motion.button>
              </li>
            ))}
          </ul>
        </section>

        {!didi ? (
          <InView className={s.noDidi}>
            <span className={s.noDidiIcon} aria-hidden>
              <UserRoundSearch />
            </span>
            <div className={s.noDidiText}>
              <p className={s.didiKicker}>{t.noDidiKicker}</p>
              <p className={s.noDidiTitle}>{t.noDidiTitle}</p>
              <p className={s.noDidiBody}>{t.noDidiBody}</p>
              <p className={s.noDidiBody}>{t.noDidiHelp}</p>
            </div>
            <Button size="sm" variant="secondary" icon={<Phone aria-hidden />} onClick={() => openContact(SUPPORT_CONTACT)} className={s.noDidiCta}>
              {t.contactSupport}
            </Button>
          </InView>
        ) : (
        <InView className={s.didi}>
          <Photo id="village-meeting" ratio="3/4" className={s.didiPhoto} alt={`${KISANI_DIDI.name}, ${t.didiRole}`} />
          <div className={s.didiPanel}>
            <p className={s.didiKicker}>{t.didiRole}</p>
            <p className={s.didiName}>{KISANI_DIDI.name}</p>
            <p className={s.didiArea}>
              {KISANI_DIDI.area}
              <br />
              {t.didiSpeaks(t.didiLangs(KISANI_DIDI.languages))}
            </p>
          </div>
          <div className={s.didiFoot}>
            <motion.button type="button" whileTap={TAP} className={s.askDidi} onClick={() => setVoiceOpen(true)} aria-haspopup="dialog">
              <span className={s.askMic} aria-hidden>
                <Mic />
              </span>
              <span className={s.askText}>
                <strong>{t.askDidi}</strong>
                <span>{t.askDidiHint}</span>
              </span>
            </motion.button>
            <div className={s.didiActions}>
              <Button size="sm" variant="secondary" icon={<Phone aria-hidden />} onClick={() => openContact(KD_CONTACT)}>
                {t.call}
              </Button>
              <Button size="sm" variant="secondary" icon={<WhatsAppIcon />} href={didiWhatsAppUrl(t.voice.messagePrefix.trim())}>
                WhatsApp
              </Button>
            </div>
          </div>
        </InView>
        )}

        {(d.events.status === 'loading' || next) && (
          <section className={s.section}>
            <SectionHead title={live ? t.happeningNow : t.nextEvent} to="/events" action={t.allEvents} />
            <div className={s.gutter} style={{ marginTop: 16 }} lang="en">
              {next ? <EventPoster event={next} ratio="4/5" /> : <Skel h={420} r="var(--r-xl)" />}
            </div>
          </section>
        )}

        <section className={s.section} aria-label={t.myFields}>
          <SectionHead meta={lands.data ? t.fieldsSummary(lands.data.length, lands.data.reduce((a, l) => a + l.areaAcres, 0)) : undefined} title={t.myFields} to="/lands" action={t.seeAll} />
          <div className="fj3-rail" style={{ marginTop: 16 }}>
            {lands.status === 'loading' && [0, 1].map((i) => <Skel key={i} w={240} h={300} r="var(--r-xl)" />)}
            {lands.data?.map((l) => <FieldTile key={l.id} land={l} />)}
            <Link to={to('/lands/new')} className={s.addField}>
              <span className={s.addPlus} aria-hidden>
                <Plus />
              </span>
              <span className={s.addLabel}>{t.addField}</span>
            </Link>
          </div>
        </section>

        {(content.status === 'loading' || lead) && (
          <section className={s.section} aria-label={t.latestNews}>
            <SectionHead title={t.latestNews} to="/learn?tab=news" action={t.seeAll} />
            {content.status === 'loading' ? (
              <div className={s.gutter}>
                <Skel h={460} r="var(--r-xl)" />
              </div>
            ) : (
              <div lang="en">
                {lead && (
                  <div className={s.coverWrap}>
                    <CoverStory item={lead} />
                  </div>
                )}
                <div className={`${s.gutter} ${s.magazine} ${cardS.masonry}`}>
                  {restNews.slice(0, 2).map((n, i) => (
                    <StoryRow key={n.id} item={n} flip={i % 2 === 1} />
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        <div className={s.gutter}>
          <Link to={to('/learn')} className={s.endLink}>
            <span>{t.browseLearn}</span>
            <ArrowUpRight aria-hidden />
          </Link>
        </div>
      </div>

      <WeatherSheet onOpenDay={openDay} open={wxOpen} onClose={() => (setWxOpen(false), (location.state as { wx?: boolean } | null)?.wx && nav('/home', { replace: true, state: {} }))} weather={weather.data} onRetry={weather.refetch} t={t} tokens={s.tokens} />

      <Sheet open={cropsOpen} onClose={() => setCropsOpen(false)} kicker={t.quick.records} title="Which crop?">
        <ul className={s.cropList}>
          {cycles.map((c) => {
            const p = cycleProgress(c);
            return (
              <li key={c.id}>
                <button type="button" className={s.cropRow} onClick={() => (setCropsOpen(false), setTimeout(() => nav(`/forms/${c.id}`), 250))}>
                  <span className={s.cropText}>
                    <strong>{t.crop(c.crop.name)}</strong>
                    <small>
                      {c.landName} · {c.crop.season} · {c.crop.areaAcres} acres
                    </small>
                    <Segments done={p.done} total={p.total} label={t.quickHint.records(p.done, p.total)} />
                  </span>
                  <span className={s.cropSteps}>{p.complete ? 'Complete' : t.quickHint.records(p.done, p.total)}</span>
                  <ChevronRight aria-hidden className={s.quickArrow} />
                </button>
              </li>
            );
          })}
        </ul>
      </Sheet>

      <Sheet open={langOpen} onClose={() => setLangOpen(false)} kicker={t.contentLang === 'en' ? t.language : `${t.language} · Language`} title={t.languagePicker.title}>
        <div className={`${s.tokens} ${s.home}`} lang={t.contentLang}>
          <LanguagePicker t={t} variant="index" onDone={() => setLangOpen(false)} />
        </div>
      </Sheet>

      <Sheet open={voiceOpen} onClose={() => setVoiceOpen(false)} kicker={t.didiRole} title={t.voice.title}>
        <div className={s.tokens} lang={t.contentLang}>
          <VoicePanel
            t={t}
            open={voiceOpen}
            onSend={(text) => afterVoice(() => openContact({ ...KD_CONTACT, message: t.voice.messagePrefix + text }))}
            onCall={() => afterVoice(() => openContact(KD_CONTACT))}
            onMessage={() => afterVoice(() => openContact(KD_CONTACT))}
            onIntent={onIntent}
          />
        </div>
      </Sheet>
    </Screen>
  );
}
