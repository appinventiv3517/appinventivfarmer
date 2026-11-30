import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { validateUserId } from '@/lib/validation';
import { InfoTip, UserIdField } from '@/d3/screens/onboarding/fields';
import { Button } from '../../ui/Button';
import { DIDI_DEMO } from '../../data/didi';
import { useNav } from '../../nav';
import { to } from '../../paths';
import { AuthShell } from './AuthShell';
import { readSignUp, updateSignUp } from './flow';

/** Sign up, step 3: a User ID (English only). */
export default function CreateUserId() {
  const nav = useNav();
  const [flow] = useState(readSignUp);
  const [value, setValue] = useState(flow?.userId ?? '');
  const [error, setError] = useState<string | null>(null);
  if (!flow?.verified) return <Navigate to={to('/signup')} replace />;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const err = validateUserId(value) ?? (value.trim().toUpperCase() === DIDI_DEMO.partnerId ? 'This User ID is taken. Choose another.' : null);
    setError(err);
    if (err) return;
    updateSignUp({ userId: value.trim() });
    nav('/signup/password');
  };
  return (
    <AuthShell title="Create User ID" text="This User ID and a password will be used to log in to your account." onSubmit={submit}>
      <UserIdField
        aside={<InfoTip label="About User IDs" text="User ID creation is restricted to English only" />}
        required
        autoFocus
        value={value}
        onChange={(v) => (setValue(v), error && setError(validateUserId(v)))}
        error={error}
        hint="4–20 English letters or numbers, starting with a letter."
        autoComplete="username"
      />
      <Button type="submit" size="lg" block>
        Continue
      </Button>
    </AuthShell>
  );
}
