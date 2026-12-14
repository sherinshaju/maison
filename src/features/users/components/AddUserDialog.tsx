'use client';

import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Info, KeyRound, Mail } from 'lucide-react';
import { Dialog } from '@/components/admin/Dialog';
import type { PickerBranch } from '@/components/admin/BranchPicker';
import { Field, Input } from '@/components/admin/Field';
import { useAction } from '@/components/admin/useAction';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { addUser } from '../onboarding';
import { generateTempPassword } from '../password';
import { addUserSchema, type AddUserForm } from '../schemas';
import type { RoleRow } from '../types';
import { RoleFields } from './RoleFields';
import { SignInDetails } from './SignInDetails';
import { TempPasswordField } from './TempPasswordField';

/** `canInvite`: the server has the Supabase secret key, so email invites are possible. */
type Props = { canInvite: boolean; roles: RoleRow[]; branches: PickerBranch[]; onClose: () => void };

const METHODS = [
  { key: 'password', icon: KeyRound, title: 'Temporary password', body: 'Ready now. You pass the password on.' },
  { key: 'email', icon: Mail, title: 'Email invite', body: 'Supabase emails them a link to set a password.' },
] as const;

/** Adds a person with any role and their branches (S5.4). Email invites appear only when the server can send them. */
export function AddUserDialog({ canInvite, roles, branches, onClose }: Props) {
  const [done, setDone] = useState<{ email: string; password: string } | null>(null);
  const { register, handleSubmit, control, setValue, setError, getValues, formState: { errors } } = useForm<AddUserForm>({
    resolver: yupResolver(addUserSchema),
    mode: 'onTouched',
    defaultValues: { email: '', fullName: '', roleId: '', branchIds: [], method: 'password', password: generateTempPassword() },
  });
  const [roleId, branchIds, method] = useWatch({ control, name: ['roleId', 'branchIds', 'method'] });
  const add = useAction(addUser, {
    setError,
    success: (d) => (d.method === 'email' ? `Invite sent to ${d.email}.` : `${d.email} can sign in now.`),
    onSuccess: (d) => (d.method === 'password' ? setDone({ email: d.email, password: getValues('password') }) : onClose()),
  });
  const submit = handleSubmit((v) => add.run(v));

  if (done) {
    return (
      <Dialog open onOpenChange={(o) => !o && onClose()} title="User added" description="Share these sign-in details with them."
        footer={<Button onClick={onClose}>Done</Button>}>
        <SignInDetails email={done.email} password={done.password} loginUrl={`${window.location.origin}/admin/login`} />
      </Dialog>
    );
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title="Add a user" description="Give them a role now; you can change it any time."
      footer={(
        <>
          <Button variant="secondary" onClick={onClose} disabled={add.pending}>Cancel</Button>
          <Button loading={add.pending} onClick={submit}>{method === 'email' ? 'Send invite' : 'Add user'}</Button>
        </>
      )}>
      <form className="space-y-5" onSubmit={submit} noValidate>
        <Field label="Email" error={errors.email?.message}>
          {(id, d) => <Input id={id} type="email" inputMode="email" autoComplete="off" spellCheck={false} aria-describedby={d} invalid={Boolean(errors.email)} {...register('email')} />}
        </Field>
        <Field label="Name (optional)" error={errors.fullName?.message}>
          {(id, d) => <Input id={id} aria-describedby={d} autoComplete="off" invalid={Boolean(errors.fullName)} {...register('fullName')} />}
        </Field>
        <RoleFields roles={roles} branches={branches} roleId={roleId ?? ''}
          onRoleChange={(r) => { setValue('roleScope', r?.scope); setValue('roleId', r?.id ?? '', { shouldDirty: true, shouldValidate: true }); }}
          branchIds={branchIds ?? []} onBranchesChange={(ids) => setValue('branchIds', ids, { shouldDirty: true, shouldValidate: true })}
          roleError={errors.roleId?.message} branchError={errors.branchIds?.message} />

        <fieldset>
          <legend className="mb-2 text-[13px] font-medium">How they get in</legend>
          <Controller control={control} name="method" render={({ field }) => (
            <div className={cn('grid gap-2', canInvite && 'sm:grid-cols-2')}>
              {METHODS.filter((m) => m.key === 'password' || canInvite).map((m) => (
                <label key={m.key} className={cn(
                  'flex min-h-11 cursor-pointer gap-3 rounded-[var(--radius-tile)] border p-3 transition-colors duration-[var(--dur-fast)] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand',
                  field.value === m.key ? 'border-brand bg-gold-soft/40' : 'border-line hover:border-gold/60',
                )}>
                  <input type="radio" className="sr-only" name={field.name} value={m.key} aria-label={m.title} checked={field.value === m.key}
                    onChange={() => field.onChange(m.key)} />
                  <m.icon className="mt-0.5 size-[18px] shrink-0 text-brand" aria-hidden />
                  <span><span className="block text-[14px] font-medium">{m.title}</span><span className="block text-[12px] text-muted">{m.body}</span></span>
                </label>
              ))}
            </div>
          )} />
        </fieldset>

        {method === 'password' ? (
          <Controller control={control} name="password" render={({ field }) => (
            <TempPasswordField value={field.value ?? ''} onChange={field.onChange} error={errors.password?.message} />
          )} />
        ) : (
          <p className="flex gap-2 text-[13px] text-muted">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
            Needs email sending set up in Supabase. If the invite doesn’t arrive, use a temporary password instead.
          </p>
        )}
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}
