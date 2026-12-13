'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { ExternalLink, Map, Pencil, Star, TriangleAlert } from 'lucide-react';
import { StatusChip } from '@/components/admin/Display';
import { Field, Input } from '@/components/admin/Field';
import { useAction } from '@/components/admin/useAction';
import { Button } from '@/components/ui/Button';
import { updateBranchContact } from '@/features/branches/actions';
import { linksSchema, type LinksValues } from '@/features/branches/schemas';
import type { BranchRecord } from '@/features/branches/types';

type LinkKey = keyof LinksValues;
const LINKS: { key: LinkKey; label: string; icon: typeof Star; missing: string; placeholder: string }[] = [
  { key: 'google_review_url', label: 'Google review link', icon: Star, missing: 'No review link', placeholder: 'https://g.page/r/…/review' },
  { key: 'google_maps_url', label: 'Google Maps link', icon: Map, missing: 'No Maps link', placeholder: 'https://maps.app.goo.gl/…' },
];

/** One branch's review and Maps links: test them, and edit them inline when allowed (spec §11). */
export function ReviewLinkCard({ branch, canEdit }: { branch: BranchRecord; canEdit: boolean }) {
  const [editing, setEditing] = useState(false);
  const values: LinksValues = { google_review_url: branch.googleReviewUrl ?? '', google_maps_url: branch.googleMapsUrl ?? '' };
  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm<LinksValues>({
    resolver: yupResolver(linksSchema), mode: 'onTouched', defaultValues: values,
  });
  const save = useAction((v: LinksValues) => updateBranchContact({ id: branch.id, values: v }), {
    setError, onSuccess: () => setEditing(false),
  });
  const missing = LINKS.filter((l) => !values[l.key]);

  return (
    <li className="rounded-[var(--radius-card)] border border-line bg-surface">
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
        <h2 className="me-auto text-[20px] leading-tight">{branch.nameEn}</h2>
        {branch.status === 'inactive' ? <StatusChip status="inactive" /> : null}
        {missing.map((l) => (
          <span key={l.key} className="inline-flex h-6 items-center gap-1 rounded-full bg-warning-bg px-2.5 text-[12px] font-medium text-warning">
            <TriangleAlert className="size-3.5" aria-hidden />{l.missing}
          </span>
        ))}
      </div>

      {editing ? (
        <form noValidate className="space-y-4 p-4" onSubmit={handleSubmit((v) => save.run(v))}>
          {LINKS.map((l) => (
            <Field key={l.key} label={`${l.label} (optional)`} error={errors[l.key]?.message}
              hint={l.key === 'google_review_url' ? 'In Google Business Profile, choose “Ask for reviews” and copy the link.' : 'In Google Maps, open the branch, choose Share and copy the link.'}>
              {(id, d) => <Input id={id} aria-describedby={d} type="url" inputMode="url" dir="ltr" placeholder={l.placeholder} invalid={Boolean(errors[l.key])} {...register(l.key)} />}
            </Field>
          ))}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={() => { reset(values); setEditing(false); }} disabled={save.pending}>Cancel</Button>
            <Button type="submit" loading={save.pending}>Save links</Button>
          </div>
        </form>
      ) : (
        <>
          <dl className="divide-y divide-line">
            {LINKS.map((l) => {
              const url = values[l.key];
              const Icon = l.icon;
              return (
                <div key={l.key} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center">
                  <dt className="flex w-48 shrink-0 items-center gap-2 text-[13px] font-medium"><Icon className="size-4 text-gold" aria-hidden />{l.label}</dt>
                  <dd className="flex min-w-0 flex-1 items-center gap-2">
                    {url ? (
                      <>
                        <span className="min-w-0 flex-1 truncate text-[13px] text-muted" dir="ltr" title={url}>{url}</span>
                        <a href={url} target="_blank" rel="noopener noreferrer" className="press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[var(--radius-control)] px-3 text-[13px] font-medium text-brand hover:bg-surface-muted">
                          <ExternalLink className="size-3.5" aria-hidden />Test link<span className="sr-only"> for {branch.nameEn} (opens in a new tab)</span>
                        </a>
                      </>
                    ) : (
                      <span className="text-[13px] text-muted">Not set — guests won’t see this button.</span>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
          {canEdit ? (
            <div className="border-t border-line px-4 py-3">
              <Button variant="secondary" size="sm" className="min-h-11" onClick={() => { reset(values); setEditing(true); }} icon={<Pencil className="size-3.5" aria-hidden />}>
                Edit links
              </Button>
            </div>
          ) : null}
        </>
      )}
    </li>
  );
}
