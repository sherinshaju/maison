'use client';

import { useForm, useWatch } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Info } from 'lucide-react';
import { Dialog } from '@/components/admin/Dialog';
import type { PickerBranch } from '@/components/admin/BranchPicker';
import { Field, Input } from '@/components/admin/Field';
import { useAction } from '@/components/admin/useAction';
import { Button } from '@/components/ui/Button';
import { inviteUser } from '../actions';
import { inviteUserSchema, MANUAL_INVITE, type InviteUserForm } from '../schemas';
import type { RoleRow } from '../types';
import { RoleFields } from './RoleFields';

type Props = { canInvite: boolean; roles: RoleRow[]; branches: PickerBranch[]; onClose: () => void };

/** Invite by email (Supabase sends the link). Without the secret key, explains the manual route instead. */
export function InviteUserDialog({ canInvite, roles, branches, onClose }: Props) {
  const { register, handleSubmit, control, setValue, setError, formState: { errors } } = useForm<InviteUserForm>({
    resolver: yupResolver(inviteUserSchema),
    mode: 'onTouched',
    defaultValues: { email: '', fullName: '', roleId: '', branchIds: [] },
  });
  const [roleId, branchIds] = useWatch({ control, name: ['roleId', 'branchIds'] });
  const invite = useAction(inviteUser, { setError, onSuccess: onClose, success: (d) => `Invite sent to ${d.email}.` });
  const submit = handleSubmit((v) => invite.run(v));

  if (!canInvite) {
    return (
      <Dialog open onOpenChange={(o) => !o && onClose()} title="Invite a user" size="sm"
        footer={<Button onClick={onClose}>Got it</Button>}>
        <div className="space-y-3 text-[14px] leading-relaxed">
          <p className="flex gap-2"><Info className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />{MANUAL_INVITE}</p>
          <ol className="list-decimal space-y-1 ps-5 text-muted">
            <li>In Supabase, open Authentication › Users and choose “Invite user”.</li>
            <li>Come back here and refresh. The person appears in the list.</li>
            <li>Choose “Edit” to give them a role and branches.</li>
          </ol>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title="Invite a user"
      description="They get an email with a link to set their password."
      footer={(
        <>
          <Button variant="secondary" onClick={onClose} disabled={invite.pending}>Cancel</Button>
          <Button loading={invite.pending} onClick={submit}>Send invite</Button>
        </>
      )}>
      <form className="space-y-5" onSubmit={submit} noValidate>
        <Field label="Email" error={errors.email?.message}>
          {(id, d) => <Input id={id} type="email" inputMode="email" autoComplete="off" aria-describedby={d} invalid={Boolean(errors.email)} {...register('email')} />}
        </Field>
        <Field label="Name (optional)" error={errors.fullName?.message}>
          {(id, d) => <Input id={id} aria-describedby={d} autoComplete="off" invalid={Boolean(errors.fullName)} {...register('fullName')} />}
        </Field>
        <RoleFields roles={roles} branches={branches} roleId={roleId ?? ''}
          onRoleChange={(r) => { setValue('roleScope', r?.scope); setValue('roleId', r?.id ?? '', { shouldDirty: true, shouldValidate: true }); }}
          branchIds={branchIds ?? []} onBranchesChange={(ids) => setValue('branchIds', ids, { shouldDirty: true, shouldValidate: true })}
          roleError={errors.roleId?.message} branchError={errors.branchIds?.message} />
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}
