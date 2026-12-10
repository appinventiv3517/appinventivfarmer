import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, Check, Circle, GraduationCap, Mail, Pencil, Phone, Plus, Trash2, UserRound, Users } from 'lucide-react';
import { FAMILY_RELATIONS, actions, getState, useStore, type FamilyMember } from '@/services/store';
import { KISANI_DIDI } from '@/data/people';
import { useMyDidi } from '../../providers';
import { formatDate, formatPhone, initials } from '@/lib/format';
import { validateDob, validateEmail, validatePersonName, validatePhone, validatePincode, validatePlaceName } from '@/lib/validation';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { TextField } from '../../ui/Field';
import { Toggle } from '../../ui/Controls';
import { Sheet } from '../../ui/Sheet';
import { useToast } from '../../ui/Toast';
import { PhotoSource } from '../../ui/PhotoSource';
import { Facts, Ring, Section } from '../../ui/Kit';
import { PickerField } from '../profile-setup/Picker';
import { EDUCATION } from '../profile-setup/ProfileSetup';
import { SWAP } from '../../motion/tokens';
import s from './MyProfile.module.css';

/** Resize a chosen photo to a small square JPEG so it fits in device storage. */
function squareJpeg(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = 320;
      const m = Math.min(img.width, img.height);
      c.getContext('2d')?.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, 320, 320);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => (URL.revokeObjectURL(url), resolve(null));
    img.src = url;
  });
}

interface Form {
  name: string;
  gender: string;
  dob: string;
  village: string;
  taluka: string;
  district: string;
  pincode: string;
  relation: 'father' | 'spouse';
  relationName: string;
  altPhone: string;
  email: string;
  education: string;
}

/** Add or edit one household member. */
function MemberSheet({ member, onClose }: { member: FamilyMember | null; onClose: () => void }) {
  const toast = useToast();
  const [m, setM] = useState<FamilyMember>(member ?? { id: '', name: '', relation: '', age: '', phone: '' });
  const [err, setErr] = useState<Record<string, string | null>>({});
  const save = () => {
    const age = Number(m.age);
    const e = {
      name: validatePersonName(m.name, 'name'),
      relation: m.relation ? null : 'Choose the relation.',
      age: m.age && (!Number.isInteger(age) || age < 0 || age > 120) ? 'Enter an age between 0 and 120.' : null,
      phone: m.phone ? validatePhone(m.phone) : null,
    };
    setErr(e);
    if (Object.values(e).some(Boolean)) return;
    actions.saveFamilyMember({ ...m, id: m.id || `f${Date.now()}`, name: m.name.trim() });
    toast({ message: member ? 'Family member updated' : 'Family member added', tone: 'success' });
    onClose();
  };
  return (
    <div className="fj3-stack" style={{ ['--gap' as string]: '16px' }}>
      <TextField label="Full name" required value={m.name} onChange={(e) => (setM({ ...m, name: e.target.value }), setErr({ ...err, name: null }))} error={err.name} data-autofocus />
      <PickerField label="Relation" required value={m.relation} onChange={(v) => (setM({ ...m, relation: v }), setErr({ ...err, relation: null }))} options={FAMILY_RELATIONS.map((r) => ({ value: r, label: r }))} placeholder="Select relation" sheetTitle="Relation" error={err.relation} />
      <div className={s.grid2}>
        <TextField label="Age" optional inputMode="numeric" maxLength={3} value={m.age ?? ''} onChange={(e) => (setM({ ...m, age: e.target.value.replace(/\D/g, '') }), setErr({ ...err, age: null }))} error={err.age} suffix="years" />
        <TextField label="Mobile" optional inputMode="numeric" maxLength={10} value={m.phone ?? ''} onChange={(e) => (setM({ ...m, phone: e.target.value.replace(/\D/g, '') }), setErr({ ...err, phone: null }))} error={err.phone} />
      </div>
      <Button size="lg" block onClick={save}>
        {member ? 'Save' : 'Add member'}
      </Button>
    </div>
  );
}

/** My profile in the Kisani Didi app's layout: photo and completion, details, additional details, family, Kisani Didi, address. */
export default function Profile() {
  const toast = useToast();
  const profile = useStore((st) => st.profile);
  const d = useStore((st) => st.profileDetails);
  const family = useStore((st) => st.family);
  const phone = useStore((st) => st.session.phone || st.profile.phone);
  const didi = useMyDidi();
  const [edit, setEdit] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [member, setMember] = useState<FamilyMember | 'new' | null>(null);
  const [removing, setRemoving] = useState<FamilyMember | null>(null);
  const [err, setErr] = useState<Partial<Record<keyof Form, string | null>>>({});
  const [busy, setBusy] = useState(false);
  const current = (): Form => ({ name: profile.name, gender: d.gender, dob: d.dob, village: profile.village, taluka: profile.taluka, district: profile.district, pincode: profile.pincode, relation: d.relation, relationName: d.relationName, altPhone: d.altPhone.replace(/\D/g, ''), email: d.email, education: d.education });
  const [f, setF] = useState<Form>(current);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => (setF((x) => ({ ...x, [k]: v })), setErr((e) => ({ ...e, [k]: null })));

  const items = [
    { label: 'Profile photo', done: !!d.photo },
    { label: 'Personal details', done: !!d.gender && !!d.dob },
    { label: 'Additional details', done: !!d.relationName && !!d.education },
    { label: 'Address', done: !!profile.village && !!profile.district && !!profile.pincode },
    { label: 'Family', done: family.length > 0 },
  ];
  const pct = Math.round((items.filter((i) => i.done).length / items.length) * 100);

  const save = async () => {
    const e = {
      name: validatePersonName(f.name, 'full name'),
      dob: validateDob(f.dob),
      village: validatePlaceName(f.village, 'village'),
      district: validatePlaceName(f.district, 'district'),
      pincode: validatePincode(f.pincode),
      relationName: validatePersonName(f.relationName, f.relation === 'father' ? 'father’s name' : 'spouse’s name'),
      altPhone: f.altPhone ? validatePhone(f.altPhone) ?? (f.altPhone === phone ? 'Use a number other than your own.' : null) : null,
      email: f.email ? validateEmail(f.email) : null,
      education: f.education ? null : 'Select your highest education.',
    };
    setErr(e);
    if (Object.values(e).some(Boolean)) return toast({ message: 'Check the highlighted fields.', tone: 'error' });
    setBusy(true);
    await new Promise((r) => setTimeout(r, 500));
    actions.updateProfile({ name: f.name.trim(), village: f.village.trim(), taluka: f.taluka.trim(), district: f.district.trim(), pincode: f.pincode });
    actions.saveProfileDetails({ ...getState().profileDetails, gender: f.gender as typeof d.gender, dob: f.dob, relation: f.relation, relationName: f.relationName.trim(), altPhone: f.altPhone, email: f.email.trim(), education: f.education });
    setBusy(false);
    setEdit(false);
    toast({ message: 'Profile saved', tone: 'success' });
  };

  return (
    <Screen
      title="My profile"
      backTo="/account"
      actions={
        !edit && (
          <Button size="sm" variant="tonal" icon={<Pencil aria-hidden />} onClick={() => (setF(current()), setEdit(true))}>
            Edit
          </Button>
        )
      }
      footer={
        edit ? (
          <div className={s.footRow}>
            <Button size="lg" variant="secondary" onClick={() => (setEdit(false), setErr({}))}>
              Cancel
            </Button>
            <Button size="lg" block onClick={save} loading={busy}>
              Save changes
            </Button>
          </div>
        ) : undefined
      }
    >
      <PageTitle kicker={`Farmer · @${profile.username}`} title={profile.name} />
      <div className={s.sub}>
        <div className={s.photoRow}>
          <button type="button" className={s.bigPhoto} onClick={() => setPhotoOpen(true)} aria-label={d.photo ? 'Change profile photo' : 'Add profile photo'} aria-haspopup="dialog">
            {d.photo ? <img src={d.photo} alt="" /> : <span>{initials(profile.name)}</span>}
            <span className={s.cam}>
              <Camera aria-hidden />
            </span>
          </button>
          <PhotoSource
            open={photoOpen}
            onClose={() => setPhotoOpen(false)}
            hasPhoto={!!d.photo}
            onPick={async (file) => {
              const img = await squareJpeg(file);
              if (!img) return toast({ message: 'Unable to preview the photo. Please re-upload.', tone: 'error' });
              actions.saveProfileDetails({ ...getState().profileDetails, photo: img });
              toast({ message: 'Profile photo updated', tone: 'success' });
            }}
            onRemove={() => (actions.saveProfileDetails({ ...getState().profileDetails, photo: '' }), toast({ message: 'Profile photo removed', tone: 'info' }))}
          />
          <div className={s.completion}>
            <Ring value={pct} size={64} stroke={6} label={`Profile ${pct}% complete`} tone={pct === 100 ? 'green' : 'clay'} />
            <ul>
              {items.map((i) => (
                <li key={i.label} className={i.done ? s.itemDone : ''}>
                  {i.done ? <Check aria-hidden /> : <Circle aria-hidden />} {i.label}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {edit ? (
            <motion.div key="edit" className={s.formEdit} {...SWAP}>
              <TextField label="Full name" required value={f.name} onChange={(e) => set('name', e.target.value)} error={err.name} autoComplete="name" />
              <TextField label="Mobile number" value={formatPhone(phone)} readOnly disabled hint="To change your number, contact support." />
              <div>
                <p className={s.groupLabel}>Gender</p>
                <Toggle label="Gender" value={f.gender || 'male'} onChange={(g) => set('gender', g)} options={[{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }]} />
              </div>
              <TextField label="Date of birth" optional type="date" max={new Date().toISOString().slice(0, 10)} value={f.dob} onChange={(e) => set('dob', e.target.value)} error={err.dob} />
              <TextField label="Village" required value={f.village} onChange={(e) => set('village', e.target.value)} error={err.village} />
              <div className={s.grid2}>
                <TextField label="Mandal" value={f.taluka} onChange={(e) => set('taluka', e.target.value)} />
                <TextField label="District" required value={f.district} onChange={(e) => set('district', e.target.value)} error={err.district} />
              </div>
              <TextField label="PIN code" required inputMode="numeric" maxLength={6} value={f.pincode} onChange={(e) => set('pincode', e.target.value.replace(/\D/g, ''))} error={err.pincode} />
              <h3 className={s.editHead}>Additional details</h3>
              <div>
                <p className={s.groupLabel}>Whose name will you add?</p>
                <Toggle label="Whose name will you add?" value={f.relation} onChange={(r) => set('relation', r)} options={[{ value: 'father', label: 'Father' }, { value: 'spouse', label: 'Spouse' }]} />
              </div>
              <TextField label={f.relation === 'father' ? 'Father’s full name' : 'Spouse’s full name'} required value={f.relationName} onChange={(e) => set('relationName', e.target.value)} error={err.relationName} />
              <TextField label="Family member’s mobile number" optional inputMode="numeric" maxLength={10} value={f.altPhone} onChange={(e) => set('altPhone', e.target.value.replace(/\D/g, ''))} error={err.altPhone} />
              <TextField label="Email address" optional type="email" value={f.email} onChange={(e) => set('email', e.target.value)} error={err.email} autoComplete="email" />
              <PickerField label="Highest education" required value={f.education} onChange={(v) => set('education', v)} options={EDUCATION} placeholder="Select education level" sheetTitle="Educational details" icon={<GraduationCap aria-hidden />} error={err.education} />
            </motion.div>
          ) : (
            <motion.div key="view" className={s.formView} {...SWAP}>
              <Section title="Personal" id="pp">
                <Facts
                  items={[
                    { label: 'Full name', value: profile.name },
                    { label: 'Gender', value: d.gender === 'male' ? 'Male' : d.gender === 'female' ? 'Female' : '' },
                    { label: 'Date of birth', value: d.dob ? formatDate(`${d.dob}T00:00`, 'medium') : '' },
                    { label: 'Member since', value: formatDate(`${profile.memberSince}T00:00`, 'medium') },
                  ]}
                />
              </Section>
              <Section title="Contact" id="pc">
                <Facts items={[{ label: 'Mobile', value: formatPhone(phone) }]} />
              </Section>
              <Section title="Additional details" id="pad">
                <dl className={s.stacked}>
                  {[
                    { icon: <UserRound aria-hidden />, label: d.relation === 'father' ? 'Father’s name' : 'Spouse’s name', value: d.relationName || 'N/A' },
                    { icon: <Users aria-hidden />, label: 'Family member’s mobile number', value: d.altPhone ? formatPhone(d.altPhone.replace(/\D/g, '')) : 'N/A' },
                    { icon: <Mail aria-hidden />, label: 'Email address', value: d.email || 'N/A' },
                    { icon: <GraduationCap aria-hidden />, label: 'Highest education', value: d.education || 'N/A' },
                  ].map((i) => (
                    <div key={i.label}>
                      <dt>
                        {i.icon}
                        {i.label}
                      </dt>
                      <dd>{i.value}</dd>
                    </div>
                  ))}
                </dl>
              </Section>
              <Section
                title="Family information"
                id="pfam"
                aside={
                  <Button size="sm" variant="tonal" icon={<Plus aria-hidden />} onClick={() => setMember('new')}>
                    Add
                  </Button>
                }
              >
                {family.length ? (
                  <ul className={s.family}>
                    {family.map((m) => (
                      <li key={m.id}>
                        <button type="button" className={s.familyMain} onClick={() => setMember(m)} aria-label={`Edit ${m.name}`}>
                          <span className={s.familyAvatar} aria-hidden>
                            {initials(m.name)}
                          </span>
                          <span className={s.familyText}>
                            <strong>{m.name}</strong>
                            <small>
                              {m.relation}
                              {m.age ? ` · ${m.age} years` : ''}
                              {m.phone ? ` · ${formatPhone(m.phone)}` : ''}
                            </small>
                          </span>
                        </button>
                        <button type="button" className={s.familyDel} onClick={() => setRemoving(m)} aria-label={`Remove ${m.name}`}>
                          <Trash2 aria-hidden />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={s.familyEmpty}>No family members added yet. Add the people in your household.</p>
                )}
              </Section>
              <Section title="My Kisani Didi" id="pkd">
                {!didi ? (
                  <p className={s.familyEmpty}>Not assigned yet. A Kisani Didi from your area will be assigned to you soon.</p>
                ) : (
                <div className={s.managerCard}>
                  <span className={s.managerIcon} aria-hidden>
                    <Users />
                  </span>
                  <span className={s.managerText}>
                    <strong>{KISANI_DIDI.name}</strong>
                    <small>
                      {KISANI_DIDI.area} · {formatPhone(KISANI_DIDI.phone)}
                    </small>
                  </span>
                  <Button size="sm" variant="secondary" href={`tel:${KISANI_DIDI.phone}`} icon={<Phone aria-hidden />}>
                    Call
                  </Button>
                </div>
                )}
              </Section>
              <Section title="Address" id="pa">
                <Facts
                  items={[
                    { label: 'Village', value: profile.village },
                    { label: 'Mandal', value: profile.taluka },
                    { label: 'District', value: profile.district },
                    { label: 'State', value: profile.state },
                    { label: 'PIN code', value: profile.pincode },
                  ]}
                />
              </Section>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Sheet open={!!member} onClose={() => setMember(null)} kicker="Family information" title={member === 'new' ? 'Add family member' : 'Edit family member'}>
        {member && <MemberSheet key={member === 'new' ? 'new' : member.id} member={member === 'new' ? null : member} onClose={() => setMember(null)} />}
      </Sheet>
      <Sheet
        open={!!removing}
        onClose={() => setRemoving(null)}
        variant="dialog"
        tone="danger"
        icon={<Trash2 aria-hidden />}
        title={`Remove ${removing?.name ?? ''}?`}
        description="They will be removed from your family information."
        footer={
          <div className="fj3-stack" style={{ ['--gap' as string]: '8px' }}>
            <Button block variant="danger" onClick={() => (removing && actions.removeFamilyMember(removing.id), setRemoving(null), toast({ message: 'Family member removed', tone: 'info' }))}>
              Remove
            </Button>
            <Button block variant="ghost" onClick={() => setRemoving(null)}>
              Cancel
            </Button>
          </div>
        }
      />
    </Screen>
  );
}
