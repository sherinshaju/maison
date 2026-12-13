'use client';

import { useState, useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Loader2, MapPin } from 'lucide-react';
import { Input, Select } from '@/components/admin/Field';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import type { DateRange, Preset } from '../range';

type Props = { range: DateRange; today: string; branchId: string | null; branches: { id: string; name: string }[] };

const LABELS: Record<Preset, string> = { '7': 'Last 7 days', '30': 'Last 30 days', '90': 'Last 90 days', custom: 'Custom dates' };

/** Date range presets (Dubai time) and branch filter, kept in the URL. */
export function AnalyticsFilters({ range, today, branchId, branches }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [custom, setCustom] = useState(range.preset === 'custom');
  const [from, setFrom] = useState(range.from);
  const [to, setTo] = useState(range.to);

  function go(next: { preset: Preset; from?: string; to?: string; branch?: string | null }) {
    const q = new URLSearchParams();
    q.set('range', next.preset);
    if (next.preset === 'custom') { q.set('from', next.from ?? from); q.set('to', next.to ?? to); }
    const branch = next.branch === undefined ? branchId : next.branch;
    if (branch) q.set('branch', branch);
    startTransition(() => router.push(`${pathname}?${q.toString()}`));
  }

  const active: Preset = custom ? 'custom' : range.preset;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Date range">
          {(['7', '30', '90', 'custom'] as Preset[]).map((p) => (
            <button key={p} type="button" aria-pressed={active === p}
              onClick={() => { if (p === 'custom') setCustom(true); else { setCustom(false); go({ preset: p }); } }}
              className={cn('press h-11 rounded-full border px-4 text-[13px] font-medium transition-colors duration-[var(--dur-fast)]',
                active === p ? 'border-brand bg-brand text-brand-contrast' : 'border-line bg-surface hover:border-gold/60')}>
              {LABELS[p]}
            </button>
          ))}
          {pending ? <Loader2 className="size-4 animate-spin text-muted" aria-label="Loading" /> : null}
        </div>
        {branches.length > 1 ? (
          <label className="relative flex items-center">
            <span className="sr-only">Branch</span>
            <MapPin className="pointer-events-none absolute start-3.5 size-4 text-gold" aria-hidden />
            <Select value={branchId ?? ''} className="min-w-[240px] ps-10 font-medium"
              onChange={(e) => go({ preset: range.preset, from: range.from, to: range.to, branch: e.target.value || null })}>
              <option value="">All my branches</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          </label>
        ) : null}
      </div>
      {custom ? (
        <form className="flex flex-wrap items-end gap-3 rounded-[var(--radius-card)] border border-line bg-surface p-3"
          onSubmit={(e) => { e.preventDefault(); if (from && to) go({ preset: 'custom', from, to }); }}>
          <label className="flex flex-col gap-1.5 text-[13px] font-medium">
            From
            <Input type="date" value={from} max={to || today} onChange={(e) => setFrom(e.target.value)} required className="w-44" />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] font-medium">
            To
            <Input type="date" value={to} min={from} max={today} onChange={(e) => setTo(e.target.value)} required className="w-44" />
          </label>
          <Button type="submit" loading={pending}>Show these dates</Button>
          <p className="basis-full text-[12px] text-muted">Dates are in UAE time. Up to one year at a time.</p>
        </form>
      ) : null}
    </div>
  );
}
