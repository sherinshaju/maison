'use client';

import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Dialog } from '@/components/admin/Dialog';
import { useAction } from '@/components/admin/useAction';
import { Button } from '@/components/ui/Button';
import { setTemporaryPassword } from '../onboarding';
import { generateTempPassword } from '../password';
import { tempPasswordSchema } from '../schemas';
import type { UserRow } from '../types';
import { SignInDetails } from './SignInDetails';
import { TempPasswordField } from './TempPasswordField';

type Values = { userId: string; password: string };

/** New temporary password for someone who can't sign in. Shows the details once, like Add user. */
export function TempPasswordDialog({ person, onClose }: { person: UserRow; onClose: () => void }) {
  const [done, setDone] = useState<string | null>(null);
  const { control, handleSubmit, setError, getValues, formState: { errors } } = useForm<Values>({
    resolver: yupResolver(tempPasswordSchema),
    mode: 'onTouched',
    defaultValues: { userId: person.id, password: generateTempPassword() },
  });
  const save = useAction(setTemporaryPassword, { setError, onSuccess: () => setDone(getValues('password')) });
  const submit = handleSubmit((v) => save.run(v));
  const who = person.name || person.email;

  if (done) {
    return (
      <Dialog open onOpenChange={(o) => !o && onClose()} title="New password set" description={`Share these sign-in details with ${who}.`}
        footer={<Button onClick={onClose}>Done</Button>}>
        <SignInDetails email={person.email} password={done} loginUrl={`${window.location.origin}/admin/login`} />
      </Dialog>
    );
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title="Set a new temporary password" description={person.email} size="sm"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose} disabled={save.pending}>Cancel</Button>
          <Button loading={save.pending} onClick={submit}>Set password</Button>
        </>
      )}>
      <form className="space-y-4" onSubmit={submit} noValidate>
        <p className="text-[14px] text-muted">
          {who} will be signed out on every device and must choose their own password when they next sign in.
        </p>
        <Controller control={control} name="password" render={({ field }) => (
          <TempPasswordField value={field.value} onChange={field.onChange} error={errors.password?.message} />
        )} />
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}
