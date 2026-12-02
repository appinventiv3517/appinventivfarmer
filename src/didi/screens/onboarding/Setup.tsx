import { useRef, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Camera, CheckCircle2, FileText, IdCard, Mail, Phone, ScanLine, Send, Trash2, UserRound } from 'lucide-react';
import { validateDob, validateEmail, validateIdNumber, validatePersonName, validatePhone, validatePincode } from '@/lib/validation';
import { TextArea, TextField } from '@/d3/ui/Field';
import { Toggle } from '@/d3/ui/Controls';
import { InfoTip } from '@/d3/screens/onboarding/fields';
import { useToast } from '@/d3/ui/Toast';
import { stepMotion } from '@/d3/motion/tokens';
import { Screen } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { Bar } from '../../ui/Kit';
import { PickField } from '../../ui/PickField';
import { DateField } from '../../ui/DateField';
import { didi, useDidi, type NewAccount } from '../../store';
import { EDUCATION, KYC_DOCS, OTHER, SETUP_PCT, mandalsOf, placeForPincode, villagesOf } from '../../data/places';
import { isoDay } from '../../data/dates';
import { useNav } from '../../nav';
import { to } from '../../paths';
import s from './Setup.module.css';

const STEPS = ['Basic details', 'Address details', 'Personal details'];
type Basic = NonNullable<NewAccount['basic']>;
type Address = NonNullable<NewAccount['address']>;
type Personal = NonNullable<NewAccount['personal']>;

/** Scales a photo down to a small JPEG for this device; resolves null if it can't be read. */
function readImage(file: File, px = 480): Promise<string | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, px / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = () => (URL.revokeObjectURL(url), resolve(null));
    img.src = url;
  });
}

function Header({ step, pct }: { step: number; pct: number }) {
  return (
    <div className={s.head}>
      <p className={s.pct}>
        <strong className="didi-num">{pct}%</strong> profile complete
      </p>
      <div className={s.headRow}>
        <strong>{STEPS[step - 1]}</strong>
        <small>
          ({step}/3 steps)
        </small>
      </div>
      <div className={s.segs}>
        {[1, 2, 3].map((n) => (
          <Bar key={n} value={n < step ? 100 : n === step ? (pct === 100 ? 100 : 40) : 0} label={`${STEPS[n - 1]}${n < step ? ', done' : ''}`} tone={n < step ? 'green' : 'clay'} />
        ))}
      </div>
    </div>
  );
}

/** One side of the KYC document: scan with the camera, see it, delete it. */
function DocSide({ side, doc, value, onChange, error }: { side: 'Front' | 'Back'; doc: string; value?: string; onChange: (v?: string) => void; error: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const pick = async (f?: File) => {
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) return toast({ message: 'The file is over 10 MB. Scan it again.', tone: 'error' });
    setBusy(true);
    const img = f.type === 'application/pdf' ? 'pdf' : await readImage(f);
    setBusy(false);
    if (!img) return (onChange(undefined), toast({ message: 'Unable to preview document. Please re-upload.', tone: 'error' }));
    onChange(img);
  };
  return (
    <div className={`${s.side} ${value ? s.sideDone : ''} ${error && !value ? s.sideErr : ''}`}>
      {!value && <span className={s.sideTag}>{side} side</span>}
      {value ? (
        <>
          {value !== 'pdf' ? <img src={value} alt={`${side} side of ${doc}`} className={s.sideImg} /> : <FileText aria-hidden className={s.sideIcon} />}
          <span className={s.sideText}>
            <strong>
              <CheckCircle2 aria-hidden /> File uploaded
            </strong>
            <small>{side} side</small>
          </span>
          <button type="button" className={s.sideDel} onClick={() => onChange(undefined)} aria-label={`Delete ${side.toLowerCase()} side`}>
            <Trash2 aria-hidden />
          </button>
        </>
      ) : (
        <button type="button" className={s.sideBtn} onClick={() => input.current?.click()} disabled={busy}>
          <ScanLine aria-hidden className={s.sideIcon} />
          <strong>{busy ? 'Reading…' : 'Tap to scan'}</strong>
          <small>
            {side} side of {doc}
          </small>
        </button>
      )}
      <input ref={input} type="file" accept="image/*,application/pdf" capture="environment" hidden onChange={(e) => (pick(e.target.files?.[0]), (e.target.value = ''))} />
    </div>
  );
}

function GenderTile({ value, on, onClick }: { value: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={on} className={`${s.gender} ${on ? s.genderOn : ''}`} onClick={onClick}>
      <span>{value}</span>
      <span className={`${s.genderArt} ${value === 'Female' ? s.genderF : ''}`} aria-hidden>
        <UserRound />
      </span>
    </button>
  );
}

/**
 * Profile setup after sign-up, in three steps as in the design: basic details
 * with a KYC document, home address, then personal details. Each step is saved
 * on Continue, so the Didi can stop and come back after logging in again.
 */
export default function Setup() {
  const { step: raw = '1' } = useParams();
  const acc = useDidi((st) => st.newAccount);
  const nav = useNav();
  const toast = useToast();
  const step = Number(raw) as 1 | 2 | 3;
  const [basic, setBasic] = useState<Basic>(() => acc?.basic ?? { doc: '', idNumber: '', fullName: '', gender: '', dob: '' });
  const [addr, setAddr] = useState<Address>(() => acc?.address ?? { line: '', pincode: '', state: '', district: '', mandal: '', village: '' });
  const [otherMandal, setOtherMandal] = useState(() => (acc?.address && !mandalsOf(acc.address.district).includes(acc.address.mandal) ? acc.address.mandal : ''));
  const [otherVillage, setOtherVillage] = useState('');
  const [pers, setPers] = useState<Personal>(() => acc?.personal ?? { relation: 'father', relativeName: '', altPhone: '', email: '', education: '' });
  const [err, setErr] = useState<Record<string, string | null>>({});
  const [busy, setBusy] = useState(false);
  const photo = useRef<HTMLInputElement>(null);

  if (!acc) return <Navigate to={to('/signup')} replace />;
  if (acc.step === 'submitted') return <Navigate to={to('/setup/submitted')} replace />;
  if (![1, 2, 3].includes(step) || step > acc.step) return <Navigate to={to(`/setup/${acc.step}`)} replace />;

  const clear = (k: string) => err[k] && setErr((e) => ({ ...e, [k]: null }));
  const place = placeForPincode(addr.pincode);
  const personalDone = !!(pers.photo && pers.relativeName && pers.altPhone && pers.email && pers.education);
  const pct = step === 3 && personalDone ? 100 : SETUP_PCT[step - 1];
  const go = (n: number) => nav(`/setup/${n}`);

  const next = async () => {
    if (step === 1) {
      const e = {
        doc: basic.doc ? null : 'Select a document.',
        front: basic.doc && !basic.front ? 'Scan the front side.' : null,
        back: basic.doc && !basic.back ? 'Scan the back side.' : null,
        idNumber: validateIdNumber(basic.doc === 'Voter ID' ? 'voter-id' : basic.doc === 'Driving Licence' ? 'driving-licence' : 'other', basic.idNumber),
        fullName: validatePersonName(basic.fullName, 'full name'),
        dob: basic.dob ? validateDob(basic.dob) : null,
      };
      setErr(e);
      if (e.front || e.back) toast({ message: e.front ?? e.back!, tone: 'error' });
      if (Object.values(e).some(Boolean)) return;
      didi.saveSetup({ basic: { ...basic, idNumber: basic.idNumber.trim().toUpperCase(), fullName: basic.fullName.trim() }, step: Math.max(2, acc.step as number) as 2 });
      return go(2);
    }
    if (step === 2) {
      const mandal = addr.mandal === OTHER ? otherMandal.trim() : addr.mandal;
      const village = addr.village === OTHER ? otherVillage.trim() : addr.village;
      const e = {
        line: addr.line.trim().length >= 8 ? null : 'Enter the complete address.',
        pincode: validatePincode(addr.pincode) ?? (place ? null : 'This pincode isn’t in Kisani Urjaa’s area yet. Check it, or contact support.'),
        district: place && !addr.district ? 'Select the district.' : null,
        mandal: !addr.mandal ? 'Select the mandal.' : null,
        otherMandal: addr.mandal === OTHER && !otherMandal.trim() ? 'Enter the mandal name.' : null,
        village: !addr.village ? 'Select the village.' : null,
        otherVillage: addr.village === OTHER && !otherVillage.trim() ? 'Enter the village name.' : null,
      };
      setErr(e);
      if (Object.values(e).some(Boolean)) return;
      didi.saveSetup({ address: { ...addr, line: addr.line.trim(), state: place!.state, mandal, village }, step: Math.max(3, acc.step as number) as 3 });
      return go(3);
    }
    const e = {
      photo: pers.photo ? null : 'Add a profile photo.',
      relativeName: validatePersonName(pers.relativeName, pers.relation === 'father' ? 'father’s name' : 'spouse’s name'),
      altPhone: pers.altPhone ? validatePhone(pers.altPhone) ?? (pers.altPhone === acc.phone ? 'Use a number other than your own.' : null) : null,
      email: pers.email ? validateEmail(pers.email) : null,
      education: pers.education ? null : 'Select your highest education.',
    };
    setErr(e);
    if (e.photo) toast({ message: e.photo, tone: 'error' });
    if (Object.values(e).some(Boolean)) return;
    setBusy(true);
    await new Promise((r) => setTimeout(r, 900));
    didi.saveSetup({ personal: { ...pers, relativeName: pers.relativeName.trim(), email: pers.email.trim() }, step: 'submitted', submittedAt: new Date().toISOString() });
    setBusy(false);
    nav('/setup/submitted', { replace: true });
  };

  return (
    <Screen
      title="Profile details"
      back={step > 1}
      backTo={`/setup/${step - 1}`}
      footer={
        <Button size="lg" block icon={step === 3 ? <Send aria-hidden /> : undefined} iconRight={step < 3 ? <ArrowRight aria-hidden /> : undefined} onClick={next} loading={busy}>
          {step === 3 ? 'Submit' : 'Continue'}
        </Button>
      }
    >
      <div className={s.page}>
        <Header step={step} pct={pct} />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={step} className={s.form} {...stepMotion(1)}>
            {step === 1 && (
              <>
                <div>
                  <h2 className={s.h}>
                    Profile verification<span className={s.req}> *</span>
                  </h2>
                  <p className={s.sub}>Details will be read from the document you upload.</p>
                </div>
                <PickField label="Document" value={basic.doc} onChange={(v) => (setBasic({ ...basic, doc: v, front: undefined, back: undefined }), clear('doc'))} options={KYC_DOCS.map((d) => ({ value: d, label: d }))} placeholder="Select document" required error={err.doc} />
                {basic.doc && (
                  <div className={s.sides}>
                    <DocSide side="Front" doc={basic.doc} value={basic.front} onChange={(v) => (setBasic({ ...basic, front: v }), clear('front'))} error={!!err.front} />
                    <DocSide side="Back" doc={basic.doc} value={basic.back} onChange={(v) => (setBasic({ ...basic, back: v }), clear('back'))} error={!!err.back} />
                  </div>
                )}
                {basic.doc && (
                  <button type="button" className={s.demo} onClick={() => setBasic({ ...basic, front: 'pdf', back: 'pdf' })}>
                    Demo: use sample document scans
                  </button>
                )}
                <TextField label="ID number" required prefix={<IdCard aria-hidden className={s.fi} />} placeholder="Enter ID number" value={basic.idNumber} onChange={(e) => (setBasic({ ...basic, idNumber: e.target.value }), clear('idNumber'))} error={err.idNumber} autoCapitalize="characters" />
                <section className={s.group}>
                  <h3>Add your details</h3>
                  <TextField label="Full name" required prefix={<UserRound aria-hidden className={s.fi} />} placeholder="Enter full name" value={basic.fullName} onChange={(e) => (setBasic({ ...basic, fullName: e.target.value }), clear('fullName'))} error={err.fullName} autoComplete="name" />
                  <div>
                    <p className={s.label}>Gender</p>
                    <div className={s.genders} role="radiogroup" aria-label="Gender">
                      {['Male', 'Female'].map((g) => (
                        <GenderTile key={g} value={g} on={basic.gender === g} onClick={() => setBasic({ ...basic, gender: g })} />
                      ))}
                    </div>
                  </div>
                  <DateField label="Date of birth" value={basic.dob} min="1926-01-01" max={isoDay(new Date())} onChange={(v) => (setBasic({ ...basic, dob: v }), clear('dob'))} error={err.dob} placeholder="DD/MM/YYYY" />
                </section>
              </>
            )}

            {step === 2 && (
              <>
                <h2 className={s.h}>Home address details</h2>
                <TextArea label="Complete address" required placeholder="House, street, landmark" value={addr.line} maxLength={200} onChange={(e) => (setAddr({ ...addr, line: e.target.value }), clear('line'))} error={err.line} />
                <TextField
                  label="Pincode"
                  required
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter pincode"
                  value={addr.pincode}
                  onChange={(e) => {
                    const pin = e.target.value.replace(/\D/g, '').slice(0, 6);
                    const p = placeForPincode(pin);
                    setAddr({ ...addr, pincode: pin, state: p?.state ?? '', district: p && p.districts.length === 1 ? p.districts[0] : '', mandal: '', village: '' });
                    clear('pincode');
                  }}
                  error={err.pincode}
                  hint={place ? undefined : 'State and district fill in from the pincode, e.g. 443001.'}
                />
                <TextField label="State" required readOnly value={place?.state ?? ''} placeholder="Filled from pincode" />
                <PickField label="District" required disabled={!place} value={addr.district} onChange={(v) => (setAddr({ ...addr, district: v, mandal: '', village: '' }), clear('district'))} options={(place?.districts ?? []).map((d) => ({ value: d, label: d }))} placeholder="District" error={err.district} />
                <PickField label="Mandal" required searchable disabled={!addr.district} value={addr.mandal} onChange={(v) => (setAddr({ ...addr, mandal: v, village: '' }), clear('mandal'))} options={mandalsOf(addr.district).map((m) => ({ value: m, label: m }))} placeholder="Select mandal" emptyText="No mandal found" error={err.mandal} />
                {addr.mandal === OTHER && <TextField label="Other mandal name" required placeholder="Enter mandal name" value={otherMandal} onChange={(e) => (setOtherMandal(e.target.value), clear('otherMandal'))} error={err.otherMandal} />}
                <PickField label="Village" required searchable disabled={!addr.mandal} value={addr.village} onChange={(v) => (setAddr({ ...addr, village: v }), clear('village'))} options={villagesOf(addr.mandal === OTHER ? '' : addr.mandal).map((v) => ({ value: v, label: v }))} placeholder="Select village" emptyText="No village found" error={err.village} />
                {addr.village === OTHER && <TextField label="Other village name" required placeholder="Enter village name" value={otherVillage} onChange={(e) => (setOtherVillage(e.target.value), clear('otherVillage'))} error={err.otherVillage} />}
              </>
            )}

            {step === 3 && (
              <>
                <div className={`${s.photoCard} ${err.photo && !pers.photo ? s.sideErr : ''}`}>
                  <button type="button" className={s.photoBtn} onClick={() => photo.current?.click()} aria-label={pers.photo ? 'Change profile photo' : 'Upload profile photo'}>
                    {pers.photo ? <img src={pers.photo} alt="" /> : <UserRound aria-hidden />}
                    <span className={s.cam}>
                      <Camera aria-hidden />
                    </span>
                  </button>
                  <span>{pers.photo ? 'Change profile photo' : 'Upload profile photo'}</span>
                  <input
                    ref={photo}
                    type="file"
                    accept="image/*"
                    capture="user"
                    hidden
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (!f) return;
                      const img = await readImage(f, 320);
                      if (!img) return toast({ message: 'Unable to preview the photo. Please re-upload.', tone: 'error' });
                      setPers({ ...pers, photo: img });
                      clear('photo');
                    }}
                  />
                </div>
                <section className={s.group}>
                  <h3>Additional details</h3>
                  <div className={s.relation}>
                    <p className={s.label} id="rel-q">
                      Whose name will you add? <span className={s.req}>*</span>
                    </p>
                    <Toggle
                      label="Whose name will you add?"
                      value={pers.relation}
                      onChange={(r) => (setPers({ ...pers, relation: r }), clear('relativeName'))}
                      options={[
                        { value: 'father', label: 'Father' },
                        { value: 'spouse', label: 'Spouse' },
                      ]}
                    />
                    <TextField
                      label={pers.relation === 'father' ? 'Father’s full name' : 'Spouse’s full name'}
                      required
                      prefix={<UserRound aria-hidden className={s.fi} />}
                      placeholder="As written on the ID"
                      value={pers.relativeName}
                      onChange={(e) => (setPers({ ...pers, relativeName: e.target.value }), clear('relativeName'))}
                      error={err.relativeName}
                    />
                  </div>
                  <TextField label="Alternate mobile number" optional aside={<InfoTip label="About the alternate number" text="You can also add a family member’s mobile number" />} prefix={<Phone aria-hidden className={s.fi} />} inputMode="numeric" maxLength={10} placeholder="Enter mobile number" value={pers.altPhone} onChange={(e) => (setPers({ ...pers, altPhone: e.target.value.replace(/\D/g, '') }), clear('altPhone'))} error={err.altPhone} />
                  <TextField label="Email ID" optional type="email" prefix={<Mail aria-hidden className={s.fi} />} placeholder="Enter email ID" value={pers.email} onChange={(e) => (setPers({ ...pers, email: e.target.value }), clear('email'))} error={err.email} autoComplete="email" />
                  <h3>Educational details</h3>
                  <PickField label="Highest education" required value={pers.education} onChange={(v) => (setPers({ ...pers, education: v }), clear('education'))} options={EDUCATION.map((x) => ({ value: x, label: x }))} placeholder="Select education level" error={err.education} />
                </section>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </Screen>
  );
}
