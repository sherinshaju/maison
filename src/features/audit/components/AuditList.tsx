import { Table } from '@/components/admin/Display';
import { cn } from '@/components/ui/cn';
import { formatDateTime } from '@/lib/format/date';
import type { AuditEntry } from '../api/getAuditLog';

const ACTION: Record<string, [string, string]> = {
  insert: ['Added', 'bg-success-bg text-success'],
  update: ['Changed', 'bg-warning-bg text-warning'],
  delete: ['Removed', 'bg-danger-bg text-danger'],
};

function ActionChip({ action }: { action: string }) {
  const [text, cls] = ACTION[action] ?? ['Changed', 'bg-surface-muted text-muted'];
  return <span className={cn('inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-[12px] font-medium', cls)}>{text}</span>;
}

/** Native <details>: keyboard and screen-reader friendly, no client JS. */
function Details({ entry }: { entry: AuditEntry }) {
  if (!entry.changes.length) return null;
  return (
    <details className="group mt-1.5">
      <summary className="inline-flex min-h-9 cursor-pointer select-none items-center text-[13px] font-medium text-brand underline-offset-4 hover:underline">
        Details<span className="sr-only"> for: {entry.description}</span>
      </summary>
      <dl className="mt-2 grid gap-x-4 gap-y-1.5 rounded-[var(--radius-tile)] bg-bg p-3 text-[13px] sm:grid-cols-[minmax(120px,auto)_1fr]">
        {entry.changes.map((c) => (
          <div key={c.field} className="contents">
            <dt className="text-muted">{c.label}</dt>
            <dd className="min-w-0 break-words">
              {c.from !== null && c.to !== null ? (
                <><span className="text-muted line-through decoration-muted/50">{c.from}</span> <span aria-hidden>→</span><span className="sr-only">changed to</span> <span className="font-medium">{c.to}</span></>
              ) : (
                <span className={c.to === null ? 'text-muted' : 'font-medium'}>{c.to ?? c.from}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

/** Table on wide screens, cards on phones (same data). */
export function AuditList({ entries }: { entries: AuditEntry[] }) {
  return (
    <>
      <ul className="space-y-2 md:hidden">
        {entries.map((e) => (
          <li key={e.id} className="rounded-[var(--radius-card)] border border-line bg-surface p-4">
            <div className="flex items-start justify-between gap-3">
              <p className="font-medium leading-snug">{e.description}</p>
              <ActionChip action={e.action} />
            </div>
            <p className="mt-1 text-[12px] text-muted">
              <time dateTime={e.createdAt}>{formatDateTime(e.createdAt)}</time> · {e.actor} · {e.entityLabel}
            </p>
            <Details entry={e} />
          </li>
        ))}
      </ul>
      <Table className="hidden md:block">
        <thead>
          <tr><th scope="col" className="w-44">When</th><th scope="col" className="w-56">Who</th><th scope="col">What happened</th></tr>
        </thead>
        <tbody>
          {entries.map((e) => (
            <tr key={e.id} className="[&>td]:align-top">
              <td className="whitespace-nowrap text-[13px] text-muted"><time dateTime={e.createdAt}>{formatDateTime(e.createdAt)}</time></td>
              <td className="max-w-56 truncate text-[13px]" title={e.actor}>{e.actor}</td>
              <td>
                <div className="flex items-start gap-2">
                  <ActionChip action={e.action} />
                  <div className="min-w-0">
                    <p className="font-medium leading-snug">{e.description}</p>
                    <p className="text-[12px] text-muted">{e.entityLabel}</p>
                    <Details entry={e} />
                  </div>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}
