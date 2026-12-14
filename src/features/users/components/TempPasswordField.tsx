'use client';

import { useState } from 'react';
import { Eye, EyeOff, RefreshCw } from 'lucide-react';
import { Field, Input } from '@/components/admin/Field';
import { Button } from '@/components/ui/Button';
import { generateTempPassword } from '../password';

type Props = { value: string; onChange: (value: string) => void; error?: string };

/** Temporary password with show/hide and a generator. The new person changes it on first sign-in. */
export function TempPasswordField({ value, onChange, error }: Props) {
  const [show, setShow] = useState(true);
  return (
    <Field label="Temporary password" error={error} hint="They’ll choose their own password the first time they sign in.">
      {(id, d) => (
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Input id={id} aria-describedby={d} invalid={Boolean(error)} value={value} onChange={(e) => onChange(e.target.value)}
              type={show ? 'text' : 'password'} autoComplete="new-password" spellCheck={false} autoCapitalize="off"
              className="tabular pe-12 font-mono" />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 end-0 grid w-11 place-items-center text-muted hover:text-ink">
              {show ? <EyeOff className="size-[18px]" aria-hidden /> : <Eye className="size-[18px]" aria-hidden />}
            </button>
          </div>
          <Button variant="secondary" onClick={() => onChange(generateTempPassword())} icon={<RefreshCw className="size-4" aria-hidden />}>
            Generate
          </Button>
        </div>
      )}
    </Field>
  );
}
