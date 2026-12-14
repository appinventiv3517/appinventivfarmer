import { useEffect, useState } from 'react';
import type { Crop, Season } from '@/types';
import { validateAcres, validateRequired } from '@/lib/validation';
import { Sheet } from '../../ui/Sheet';
import { Button } from '../../ui/Button';
import { GroupLabel, SelectField, TextField } from '../../ui/Field';
import { Toggle } from '../../ui/Controls';
import { Note } from '../../ui/Blocks';
import { DateField } from '../../ui/DateField';
import { toISODate } from '@/lib/dates';
import s from './Lands.module.css';

/** Common varieties sold in Maharashtra, per crop. The farmer can still type another. */
const VARIETIES: Record<string, string[]> = {
  Rice: ['IR-64', 'Sona Masuri', 'Indrayani', 'Jaya', 'Swarna'],
  Wheat: ['Lokwan', 'HD-2189', 'NIAW-301 (Trimbak)', 'GW-496', 'MACS-6222'],
  Cotton: ['AKH-081', 'Bt Cotton (RCH-659)', 'Ajeet-155', 'PKV Rajat', 'NHH-44'],
  Soybean: ['JS-335', 'JS-9305', 'MAUS-71', 'KDS-726 (Phule Sangam)'],
  'Tur (pigeon pea)': ['BSMR-736', 'ICPL-87119 (Asha)', 'BDN-711', 'Vipula'],
  'Chickpea (gram)': ['Vijay', 'Digvijay', 'JAKI-9218', 'Vishal'],
  'Green gram (moong)': ['BM-2003-2', 'Vaibhav', 'BPMR-145', 'Kopergaon'],
  Maize: ['African Tall', 'Rajarshi', 'NK-6240', 'Bio-9681'],
  Jowar: ['Maldandi M-35-1', 'Phule Vasudha', 'CSH-9', 'Parbhani Moti'],
  Sugarcane: ['Co-86032', 'CoM-0265', 'Co-VSI-9805', 'MS-10001'],
  Mustard: ['Pusa Bold', 'Varuna', 'RH-749'],
  Onion: ['N-2-4-1', 'Bhima Super', 'Phule Samarth', 'Agrifound Light Red'],
};
const OTHER_VARIETY = 'Other variety';

const COMMON = ['Rice', 'Wheat', 'Cotton', 'Soybean', 'Tur (pigeon pea)', 'Chickpea (gram)', 'Green gram (moong)', 'Maize', 'Jowar', 'Sugarcane', 'Mustard', 'Onion', 'Other'];

interface Props {
  open: boolean;
  onClose: () => void;
  maxAcres: number;
  crop?: Crop;
  onSave: (c: Crop) => void;
  onDelete?: (c: Crop) => void;
}

export function CropSheet({ open, onClose, maxAcres, crop, onSave, onDelete }: Props) {
  const [name, setName] = useState('');
  const [other, setOther] = useState('');
  const [variety, setVariety] = useState('');
  const [season, setSeason] = useState<Season>('Kharif');
  const [acres, setAcres] = useState('');
  const [sowing, setSowing] = useState('');
  const [harvest, setHarvest] = useState('');
  const [otherVariety, setOtherVariety] = useState('');
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    if (!open) return;
    const known = crop && COMMON.includes(crop.name);
    setName(crop ? (known ? crop.name : 'Other') : '');
    setOther(crop && !known ? crop.name : '');
    const list = crop ? VARIETIES[crop.name] ?? [] : [];
    const knownV = crop && list.includes(crop.variety);
    setVariety(crop ? (knownV ? crop.variety : OTHER_VARIETY) : '');
    setOtherVariety(crop && !knownV ? crop.variety : '');
    setHarvest(crop?.harvestDate ?? '');
    setSeason(crop?.season ?? 'Kharif');
    setAcres(crop ? String(crop.areaAcres) : '');
    setSowing(crop?.sowingDate ?? '');
    setErrors({});
    setConfirm(false);
  }, [open, crop]);

  const save = () => {
    const e = {
      name: name ? (name === 'Other' ? validateRequired(other, 'the crop name') : null) : 'Choose a crop.',
      variety: !variety ? 'Choose the variety.' : variety === OTHER_VARIETY ? validateRequired(otherVariety, 'the variety (as written on the seed bag)') : null,
      acres: validateAcres(acres, maxAcres),
      sowing: sowing ? null : 'Pick the sowing date.',
      harvest: harvest && sowing && harvest <= sowing ? 'The harvest date must be after the sowing date.' : null,
    };
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    onSave({ id: crop?.id ?? `c-${Date.now().toString(36)}`, name: name === 'Other' ? other.trim() : name, variety: (variety === OTHER_VARIETY ? otherVariety : variety).trim(), season, areaAcres: Number(acres), sowingDate: sowing || undefined, harvestDate: harvest || undefined });
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      kicker={crop ? 'Edit' : 'New crop'}
      title={crop ? `Edit ${crop.name}` : 'Add a crop'}
      footer={
        confirm && crop && onDelete ? (
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              Keep crop
            </Button>
            <Button variant="danger" onClick={() => onDelete(crop)}>
              Yes, remove
            </Button>
          </>
        ) : (
          <>
            {crop && onDelete && (
              <Button variant="secondary" onClick={() => setConfirm(true)}>
                Remove
              </Button>
            )}
            <Button onClick={save}>{crop ? 'Save changes' : 'Add crop'}</Button>
          </>
        )
      }
    >
      <div className={s.form}>
        <SelectField label="Crop" value={name} onChange={(v) => (setName(v), setVariety(''), setOtherVariety(''))} options={COMMON.map((c) => ({ value: c, label: c }))} placeholder="Choose a crop" error={errors.name && name !== 'Other' ? errors.name : null} />
        {name === 'Other' && <TextField label="Crop name" value={other} onChange={(e) => setOther(e.target.value)} error={errors.name} placeholder="e.g. Groundnut" />}
        <SelectField
          label="Variety"
          value={variety}
          onChange={setVariety}
          options={[...(VARIETIES[name] ?? []), OTHER_VARIETY].map((v) => ({ value: v, label: v }))}
          placeholder={name ? 'Choose the variety' : 'Choose the crop first'}
          error={variety === OTHER_VARIETY ? null : errors.variety}
        />
        {variety === OTHER_VARIETY && <TextField label="Variety name" value={otherVariety} onChange={(e) => setOtherVariety(e.target.value)} error={errors.variety} placeholder="As written on the seed bag" />}
        <div className="fj3-stack" style={{ ['--gap' as string]: '8px' }}>
          <GroupLabel>Season</GroupLabel>
          <Toggle label="Season" value={season} onChange={setSeason} options={[{ value: 'Kharif', label: 'Kharif' }, { value: 'Rabi', label: 'Rabi' }, { value: 'Zaid', label: 'Zaid' }]} />
        </div>
        <TextField label="Area" inputMode="decimal" suffix="acres" value={acres} onChange={(e) => setAcres(e.target.value.replace(/[^\d.]/g, ''))} error={errors.acres} hint={`Up to ${maxAcres} acres`} />
        <DateField label="Sowing date" required value={sowing} onChange={(v) => (setSowing(v), setErrors((x) => ({ ...x, sowing: null })))} max={toISODate(new Date())} error={errors.sowing} />
        <DateField label="Harvest date" optional value={harvest} onChange={(v) => (setHarvest(v), setErrors((x) => ({ ...x, harvest: null })))} min={sowing || undefined} error={errors.harvest} hint="Expected date if not harvested yet" />
        {confirm && (
          <Note tone="danger" title="Remove this crop from the field?">
            Season records already made are not affected.
          </Note>
        )}
      </div>
    </Sheet>
  );
}
