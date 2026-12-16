import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { formatPhone } from '@/lib/format';
import { maskPhone } from '@/lib/password';
import { validatePhone } from '@/lib/validation';
import { api } from '@/services/api';
import { useToast } from '@/d3/ui/Toast';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { PhoneField } from '../../ui/PhoneField';
import { OtpForm } from '../../ui/OtpForm';
import { SuccessMark } from '../../ui/SuccessMark';
import { FARMERS } from '../../data/farmers';
import { to } from '../../paths';
import s from './Fm.module.css';

type Step = 'phone' | 'otp' | 'done';

/**
 * Set up farmer account (Farm Manager): enter the farmer's mobile number and
 * Proceed. A number that is already registered opens that farmer instead.
 * A new number is confirmed with an OTP sent to the farmer.
 */
export default function AddFarmer() {
  const toast = useToast();
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const digits = phone.replace(/\D/g, '');
  const existing = digits.length === 10 ? FARMERS.find((f) => f.phone.replace(/\D/g, '').slice(-10) === digits) : undefined;

  const proceed = async () => {
    const err = validatePhone(digits);
    if (err) return setError(err);
    if (existing) return setError('This number is already registered.');
    setBusy(true);
    try {
      await api.sendOtp(digits);
      setStep('otp');
    } catch {
      toast({ message: 'Could not send the OTP. Try again.', tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      title="Set up farmer account"
      backTo="/home"
      footer={
        step === 'phone' ? (
          <Button size="lg" block onClick={proceed} loading={busy} disabled={digits.length !== 10}>
            Proceed
          </Button>
        ) : step === 'done' ? (
          <Button size="lg" block to="/home" replace>
            Back to Home
          </Button>
        ) : undefined
      }
    >
      {step === 'phone' && (
        <>
          <PageTitle title="Set up farmer account" deck="Enter the farmer’s mobile number." />
          <div className={s.form}>
            <PhoneField label="Mobile number" required value={phone} onChange={(v) => (setPhone(v), setError(null))} error={error} />
            {existing && (
              <Link to={to(`/farmers/${existing.id}`)} className={s.found}>
                <span>
                  <strong>{existing.name}</strong>
                  <small>
                    Already registered · {existing.village} · <span className="didi-num">{formatPhone(existing.phone)}</span>
                  </small>
                </span>
                <ChevronRight aria-hidden width={18} height={18} />
              </Link>
            )}
          </div>
        </>
      )}
      {step === 'otp' && (
        <>
          <PageTitle title="Enter the OTP" deck={`Sent to the farmer’s number ${maskPhone(digits)}. Ask the farmer to read it out.`} />
          <div className={s.form}>
            <OtpForm phone={digits} action="Verify" onVerified={() => setStep('done')} />
          </div>
        </>
      )}
      {step === 'done' && (
        <div className={s.done}>
          <SuccessMark size={96} label="Done" />
          <PageTitle title="Farmer account set up" deck={`Account created for ${formatPhone(digits)}.`} />
        </div>
      )}
    </Screen>
  );
}
