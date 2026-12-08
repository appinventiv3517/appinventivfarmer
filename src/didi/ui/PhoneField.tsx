import type { InputHTMLAttributes, ReactNode } from 'react';
import { TextField } from '@/d3/ui/Field';
import { formatMobile } from '@/d3/screens/onboarding/fields';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix' | 'onChange' | 'value'> & { label: string; value: string; onChange: (v: string) => void; error?: string | null; hint?: string; aside?: ReactNode };

/** Mobile number with +91, at the normal field size (the Farmer App's field is oversized for this app). */
export function PhoneField({ label, value, onChange, error, hint, ...rest }: Props) {
  return <TextField label={label} prefix="+91" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="Enter mobile number" value={value} onChange={(e) => onChange(formatMobile(e.target.value))} error={error} hint={hint} {...rest} />;
}
