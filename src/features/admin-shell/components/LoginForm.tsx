'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/admin/Field';
import { createClient } from '@/lib/supabase/browser';

const schema = yup.object({
  email: yup.string().trim().email('Enter a valid email address').required('Enter your email address'),
  password: yup.string().required('Enter your password'),
});
type Values = yup.InferType<typeof schema>;

/** Only relative /admin paths are allowed after sign-in (no open redirects). */
function safeNext(next: string | null): string {
  return next && next.startsWith('/admin') && !next.startsWith('//') ? next : '/admin';
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [show, setShow] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: yupResolver(schema), mode: 'onTouched' });

  async function onSubmit(values: Values) {
    setFormError(null);
    const { error } = await createClient().auth.signInWithPassword(values);
    if (error) {
      setFormError(
        error.status === 429 ? 'Too many attempts. Wait a minute and try again.'
          : error.code === 'email_not_confirmed' ? 'This email hasn’t been confirmed yet. Ask a Super Admin to confirm it in Supabase.'
            : (error.status ?? 0) >= 500 ? 'Sign-in is unavailable right now (server problem). Try again in a minute.'
              : 'That email and password don’t match. Check them and try again.',
      );
      return;
    }
    router.replace(safeNext(params.get('next')));
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {formError ? <p role="alert" className="rounded-[var(--radius-control)] bg-danger-bg px-4 py-3 text-[14px] text-danger">{formError}</p> : null}
      <Field label="Email" error={errors.email?.message}>
        {(id, d) => <Input id={id} aria-describedby={d} type="email" autoComplete="username" inputMode="email" invalid={Boolean(errors.email)} {...register('email')} />}
      </Field>
      <Field label="Password" error={errors.password?.message}>
        {(id, d) => (
          <div className="relative">
            <Input id={id} aria-describedby={d} type={show ? 'text' : 'password'} autoComplete="current-password" invalid={Boolean(errors.password)} className="pe-12" {...register('password')} />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 end-0 grid w-11 place-items-center text-muted hover:text-ink">
              {show ? <EyeOff className="size-[18px]" aria-hidden /> : <Eye className="size-[18px]" aria-hidden />}
            </button>
          </div>
        )}
      </Field>
      <Button type="submit" size="lg" className="w-full justify-center" loading={isSubmitting}>Sign in</Button>
      <p className="text-center text-[13px]">
        <Link href="/admin/reset-password" className="text-brand underline underline-offset-4">Forgot your password?</Link>
      </p>
    </form>
  );
}
