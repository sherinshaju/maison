'use client';

import { useState } from 'react';
import { Check, Copy, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';

type Props = { email: string; password: string; loginUrl: string };

/** Shown once after adding someone with a temporary password, so it can be passed on safely. */
export function SignInDetails({ email, password, loginUrl }: Props) {
  const [copied, setCopied] = useState(false);
  const text = `Sign in to the MSM menu admin\n${loginUrl}\nEmail: ${email}\nTemporary password: ${password}\nYou’ll choose your own password after signing in.`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-4">
      <dl className="divide-y divide-line rounded-[var(--radius-tile)] border border-line text-[14px]">
        {[['Sign-in page', loginUrl], ['Email', email], ['Temporary password', password]].map(([label, value]) => (
          <div key={label} className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:justify-between sm:gap-4">
            <dt className="text-muted">{label}</dt>
            <dd className="break-all font-medium [&]:select-all">{label === 'Temporary password' ? <span className="font-mono">{value}</span> : value}</dd>
          </div>
        ))}
      </dl>
      <Button variant="secondary" onClick={copy} icon={copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}>
        {copied ? 'Copied' : 'Copy sign-in details'}
      </Button>
      <p role="status" className="sr-only">{copied ? 'Sign-in details copied' : ''}</p>
      <p className="flex gap-2 rounded-[var(--radius-tile)] bg-warning-bg p-3 text-[13px] text-warning">
        <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
        This password won’t be shown again. Send it to them directly (not in a group chat). They’ll replace it when they first sign in.
      </p>
    </div>
  );
}
