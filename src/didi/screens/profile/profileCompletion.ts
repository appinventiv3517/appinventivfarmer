import type { DidiProfile } from '../../data/didi';
import type { Verification } from '../../store';

/** What makes a Kisani Didi profile complete: each item counts equally. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function profileItems(p: DidiProfile, _v?: Verification) {
  return [
    { label: 'Profile photo', done: !!p.photo },
    { label: 'Contact details', done: !!p.phone },
    { label: 'Personal details', done: !!p.gender && !!p.dob },
    { label: 'Address', done: !!p.village && !!p.district && !!p.pincode },
    { label: 'Additional details', done: !!p.relativeName && !!p.altPhone && !!p.education },
  ];
}

export function profilePct(p: DidiProfile, v?: Verification): number {
  const items = profileItems(p, v);
  return Math.round((items.filter((i) => i.done).length / items.length) * 100);
}
