'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/admin/Field';
import { createClient } from '@/lib/supabase/browser';
import { passwordProblem } from '@/features/users/password';

function schemaFor(email: string) {
  return yup.object({
    password: yup.string().required('Enter a new password').test('strong', '', function (value) {
      const problem = passwordProblem(value ?? '', email);
      return problem ? this.createError({ message: problem }) : true;
    }),
    confirm: yup.string().required('Type it again').oneOf([yup.ref('password')], 'The two passwords don’t match'),
  });
}
type Values = { password: string; confirm: string };

/** Replaces the temporary password, clears the first-sign-in flag, then opens the admin. */
export function SetPasswordForm({ email }: { email: string }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: yupResolver(schemaFor(email)), mode: 'onTouched',
  });

  async function onSubmit({ password }: Values) {
    setFormError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setFormError(error.code === 'same_password'
        ? 'Choose a password different from the temporary one.'
        : 'That password couldn’t be saved. Try a longer one you haven’t used before.');
      return;
    }
    const cleared = await supabase.rpc('clear_password_change');
    if (cleared.error) {
      setFormError('Your password was saved, but the admin couldn’t record it. Refresh the page and try once more.');
      return;
    }
    router.replace('/admin');
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {formError ? <p role="alert" className="rounded-[var(--radius-control)] bg-danger-bg px-4 py-3 text-[14px] text-danger">{formError}</p> : null}
      <input type="email" autoComplete="username" value={email} readOnly hidden />
      <Field label="New password" error={errors.password?.message} hint="At least 10 characters, with letters and numbers.">
        {(id, d) => <Input id={id} aria-describedby={d} type="password" autoComplete="new-password" invalid={Boolean(errors.password)} {...register('password')} />}
      </Field>
      <Field label="Type it again" error={errors.confirm?.message}>
        {(id, d) => <Input id={id} aria-describedby={d} type="password" autoComplete="new-password" invalid={Boolean(errors.confirm)} {...register('confirm')} />}
      </Field>
      <Button type="submit" size="lg" className="w-full justify-center" loading={isSubmitting}>Save and continue</Button>
    </form>
  );
}
