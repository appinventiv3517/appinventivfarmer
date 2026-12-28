import { DIDI_PROFILE, type DidiProfile } from './didi';

/*
 * The O&M role. The demo O&M person is Vinod Tayade, who already handles some
 * of the Farm Operator's and Farm Manager's sample complaints.
 */

/** Demo sign-in for the O&M role. */
export const OM_DEMO = { id: 'ONM00001', password: 'onm12345', phone: '9000000052', otp: '123456' } as const;

/** The O&M person's profile, in the same shape as the other roles'. */
export const OM_ACCOUNT: DidiProfile = {
  ...DIDI_PROFILE,
  partnerId: OM_DEMO.id,
  name: 'Vinod Tayade',
  role: 'O&M',
  phone: OM_DEMO.phone,
  email: 'vinod.t@kisaniurjaa.example',
  gender: 'Male',
  dob: '1989-06-17',
  cluster: 'Buldhana district',
  village: 'Mehkar',
  mandal: 'Mehkar',
  pincode: '443301',
  joined: '2024-02-05',
  relation: 'father',
  relativeName: 'Prakash Tayade',
  altPhone: '9000000053',
  education: 'Diploma',
};
