'use client';

import { Controller, useForm, useWatch } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { KeyRound } from 'lucide-react';
import { Dialog } from '@/components/admin/Dialog';
import type { PickerBranch } from '@/components/admin/BranchPicker';
import { Field, Input } from '@/components/admin/Field';
import { Switch } from '@/components/admin/Switch';
import { useAction } from '@/components/admin/useAction';
import { Button } from '@/components/ui/Button';
import { updateUser } from '../actions';
import { editUserSchema, type EditUserForm } from '../schemas';
import type { RoleRow, UserRow } from '../types';
import { RoleFields } from './RoleFields';

type Props = { person: UserRow; isSelf: boolean; roles: RoleRow[]; branches: PickerBranch[]; onClose: () => void; onResetPassword: () => void };

export function EditUserDialog({ person, isSelf, roles, branches, onClose, onResetPassword }: Props) {
  const role = roles.find((r) => r.id === person.roleId);
  const { register, handleSubmit, control, setValue, setError, formState: { errors } } = useForm<EditUserForm>({
    resolver: yupResolver(editUserSchema),
    mode: 'onTouched',
    defaultValues: {
      userId: person.id, fullName: person.name, roleId: person.roleId ?? '', roleScope: role?.scope,
      branchIds: person.branchIds, status: person.status,
    },
  });
  const [roleId, branchIds] = useWatch({ control, name: ['roleId', 'branchIds'] });
  const save = useAction(updateUser, { setError, onSuccess: onClose });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={`Edit ${person.name || person.email}`} description={person.email}
      footer={(
        <>
          <Button variant="secondary" onClick={onClose} disabled={save.pending}>Cancel</Button>
          <Button loading={save.pending} onClick={handleSubmit((v) => save.run(v))}>Save</Button>
        </>
      )}>
      <form className="space-y-5" onSubmit={handleSubmit((v) => save.run(v))} noValidate>
        <Field label="Name (optional)" error={errors.fullName?.message}>
          {(id, d) => <Input id={id} aria-describedby={d} invalid={Boolean(errors.fullName)} autoComplete="off" {...register('fullName')} />}
        </Field>
        <RoleFields roles={roles} branches={branches} roleId={roleId ?? ''}
          onRoleChange={(r) => { setValue('roleScope', r?.scope); setValue('roleId', r?.id ?? '', { shouldDirty: true, shouldValidate: true }); }}
          branchIds={branchIds ?? []} onBranchesChange={(ids) => setValue('branchIds', ids, { shouldDirty: true, shouldValidate: true })}
          roleError={errors.roleId?.message} branchError={errors.branchIds?.message}
          lockedReason={isSelf ? 'You can’t change your own role or branches. Another Super Admin can do it for you.' : undefined} />
        <Controller control={control} name="status" render={({ field }) => (
          <div className="flex items-start justify-between gap-4 rounded-[var(--radius-tile)] border border-line p-4">
            <div>
              <p className="font-medium">Can sign in</p>
              <p className="text-[13px] text-muted">
                {isSelf ? 'You can’t disable your own account.' : field.value === 'active'
                  ? 'Turn off to block this person straight away. Their history stays in the audit log.'
                  : 'Disabled: they can’t open the admin until you turn this back on.'}
              </p>
            </div>
            <Switch checked={field.value === 'active'} disabled={isSelf} label="Can sign in"
              onCheckedChange={(on) => field.onChange(on ? 'active' : 'disabled')} />
          </div>
        )} />
        {isSelf ? null : (
          <div className="flex flex-col gap-3 rounded-[var(--radius-tile)] border border-line p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium">Password</p>
              <p className="text-[13px] text-muted">Forgot it? Give them a temporary one; they choose their own at next sign-in.</p>
            </div>
            <Button variant="secondary" onClick={onResetPassword} disabled={save.pending} icon={<KeyRound className="size-4" aria-hidden />}>
              Set new temporary password
            </Button>
          </div>
        )}
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}
