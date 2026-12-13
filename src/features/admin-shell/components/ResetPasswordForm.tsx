'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/admin/Field';
import { createClient } from '@/lib/supabase/browser';

/** Step 1: request a reset email. Step 2 (arriving from the email with a session): set a new password. */
export function ResetPasswordForm() {
  const router = useRouter();
  const [hasSession, setHasSession] = useState<boolean | null>(null);
  const [value, setValue] = useState('');
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setHasSession(Boolean(data.user)));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    setBusy(true);
    setMessage(null);
    if (hasSession) {
      if (value.length < 10) {
        setBusy(false);
        return setMessage({ tone: 'error', text: 'Use at least 10 characters.' });
      }
      const { error } = await supabase.auth.updateUser({ password: value });
      setBusy(false);
      if (error) return setMessage({ tone: 'error', text: 'Couldn’t save that password. Try a longer one that you haven’t used before.' });
      router.replace('/admin');
      router.refresh();
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(value)) {
      setBusy(false);
      return setMessage({ tone: 'error', text: 'Enter a valid email address.' });
    }
    const redirectTo = `${window.location.origin}/admin/auth/callback?next=/admin/reset-password`;
    await supabase.auth.resetPasswordForEmail(value.trim(), { redirectTo });
    setBusy(false);
    // Same message whether or not the account exists (maison-app-security §4).
    setMessage({ tone: 'ok', text: 'If that email has an account, a reset link is on its way. It works once and expires in an hour.' });
  }

  if (hasSession === null) return <p className="text-muted">Loading…</p>;
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {message ? (
        <p role="status" className={message.tone === 'ok' ? 'rounded-[var(--radius-control)] bg-success-bg px-4 py-3 text-success' : 'rounded-[var(--radius-control)] bg-danger-bg px-4 py-3 text-danger'}>
          {message.text}
        </p>
      ) : null}
      <Field label={hasSession ? 'New password' : 'Email'} hint={hasSession ? 'At least 10 characters.' : undefined}>
        {(id, d) => (
          <Input id={id} aria-describedby={d} type={hasSession ? 'password' : 'email'} autoComplete={hasSession ? 'new-password' : 'username'}
            value={value} onChange={(e) => setValue(e.target.value)} />
        )}
      </Field>
      <Button type="submit" size="lg" className="w-full justify-center" loading={busy}>{hasSession ? 'Save new password' : 'Send reset link'}</Button>
    </form>
  );
}
