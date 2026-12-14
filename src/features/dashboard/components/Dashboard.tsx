import Image from 'next/image';
import Link from 'next/link';
import { Eye, Layers, MapPinned, Megaphone, Pencil, QrCode, ScanLine, Store, ToggleRight, UtensilsCrossed } from 'lucide-react';
import { Monogram } from '@/components/brand/Monogram';
import { buttonClass } from '@/components/ui/Button';
import { PageHeader, Panel, StatCard, StatusChip } from '@/components/admin/Display';
import { formatAED } from '@/lib/format/money';
import { relativeFromNow } from '@/lib/format/date';
import { mediaUrl } from '@/lib/media';
import type { AdminUser } from '@/lib/auth/session';
import { canEditAvailability, canOpenBranchMenu, canSeeAnalytics, canSeeCatalogue, canSeePromotions, canViewQr } from '@/features/admin-shell/access';
import { getDashboard } from '../api/getDashboard';

const entityLabel: Record<string, string> = {
  products: 'Product', branch_products: 'Branch price/availability', offers: 'Offer', banners: 'Banner', categories: 'Category',
};

function describe(r: { action: string; entity_type: string; new_values: Record<string, unknown> | null }): string {
  const v = r.new_values ?? {};
  if (r.entity_type === 'branch_products') {
    if ('is_available' in v) return v.is_available ? 'Marked available' : 'Marked sold out';
    if ('custom_price' in v) return v.custom_price === null ? 'Reset to default price' : `Branch price set to ${formatAED(String(v.custom_price))}`;
    if ('is_assigned' in v) return v.is_assigned ? 'Added to branch menu' : 'Removed from branch menu';
  }
  if ('base_price' in v) return `Default price set to ${formatAED(String(v.base_price))}`;
  if ('status' in v) return `Status changed to ${String(v.status)}`;
  return `${entityLabel[r.entity_type] ?? r.entity_type} ${r.action === 'insert' ? 'created' : r.action === 'delete' ? 'deleted' : 'edited'}`;
}

const TILE = 'flex min-h-11 flex-col items-center justify-center gap-1 rounded-lg py-1.5 hover:bg-surface-muted';

/** A product card links to its editor only for people who can edit products. */
function ProductLink({ href, children }: { href: string | null; children: React.ReactNode }) {
  return href ? <Link href={href} className="group block">{children}</Link> : <div className="block">{children}</div>;
}

export async function Dashboard({ user }: { user: AdminUser }) {
  const d = await getDashboard(user);
  const p = user.permissions;
  // Only what this role can act on: every card and link leads somewhere they're allowed to go.
  const branchLinks = [
    canOpenBranchMenu(p) ? 'menu' : canEditAvailability(p) ? 'availability' : null,
    'preview',
    canViewQr(p) ? 'qr' : null,
  ].filter(Boolean);
  const first = user.name.split(' ')[0];
  return (
    <>
      <PageHeader
        title={`Welcome, ${first}`}
        description={user.isGlobal ? 'Your digital menu across all branches.' : `Your branches: ${user.branches.map((b) => b.name).join(', ')}.`}
        actions={user.permissions.has('products.manage') ? <Link href="/admin/products/new" className={buttonClass('primary')}>Add product</Link> : (
          user.permissions.has('availability.edit') ? <Link href="/admin/availability" className={buttonClass('primary')}><ToggleRight className="size-4" aria-hidden />Update availability</Link> : null
        )}
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard emphasis icon={UtensilsCrossed} label="Products" value={d.counts.products} hint={`${d.counts.assigned} branch listings`} />
        {canSeeCatalogue(p) ? <StatCard icon={Layers} label="Active categories" value={d.counts.categories} /> : null}
        <StatCard icon={MapPinned} label="Branches" value={d.counts.branches} hint={`${d.counts.activeBranches} active`} />
        {canSeePromotions(p) ? <StatCard icon={Megaphone} label="Live offers" value={d.counts.offers} hint={`${d.counts.banners} live banners`} /> : null}
        {canSeeAnalytics(p) ? <StatCard icon={ScanLine} label="QR scans (30 days)" value={d.counts.scans ?? 0} /> : null}
      </div>

      <Panel title={`Branches (${user.branches.length})`} className="mt-6" padded={false}
        actions={user.permissions.has('branches.manage') ? <Link href="/admin/branches" className="text-[13px] font-medium text-brand underline-offset-4 hover:underline">Manage branches</Link> : null}>
        <ul className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
          {user.branches.map((b) => (
            <li key={b.id} className="flex flex-col rounded-[var(--radius-tile)] border border-line bg-bg/50 p-3.5">
              <div className="flex items-start gap-2.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand text-gold"><Store className="size-4" aria-hidden /></span>
                <div className="min-w-0">
                  <p className="font-medium leading-snug">{b.name}</p>
                  <div className="mt-1"><StatusChip status={b.status} /></div>
                </div>
              </div>
              <div className="mt-3 grid auto-cols-fr grid-flow-col gap-1 border-t border-line pt-2 text-[12px]">
                {branchLinks.includes('menu') ? <Link href={`/admin/pricing?branch=${b.id}`} className={TILE}><Pencil className="size-4 text-brand" aria-hidden />Menu</Link> : null}
                {branchLinks.includes('availability') ? <Link href={`/admin/availability?branch=${b.id}`} className={TILE}><ToggleRight className="size-4 text-brand" aria-hidden />Sold out</Link> : null}
                <a href={`/${b.slug}`} target="_blank" rel="noreferrer" className={TILE}><Eye className="size-4 text-brand" aria-hidden />Preview</a>
                {branchLinks.includes('qr') ? <Link href={`/admin/qr#${b.slug}`} className={TILE}><QrCode className="size-4 text-brand" aria-hidden />QR</Link> : null}
              </div>
            </li>
          ))}
        </ul>
      </Panel>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Latest products" padded={false}
          actions={user.permissions.has('products.manage') ? <Link href="/admin/products" className="text-[13px] font-medium text-brand underline-offset-4 hover:underline">All products</Link> : null}>
          <ul className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3">
            {d.latest.map((item) => {
              const src = mediaUrl(item.image);
              return (
                <li key={item.id}>
                  <ProductLink href={p.has('products.manage') ? `/admin/products/${item.id}` : null}>
                    <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-tile)] bg-surface-muted">
                      {src ? <Image src={src} alt="" fill sizes="200px" className="object-cover" unoptimized={!item.image?.path} /> : <div className="grid h-full place-items-center"><Monogram className="h-8 w-7 opacity-40" /></div>}
                    </div>
                    <p className="mt-2 truncate text-[14px] font-medium group-hover:text-brand">{item.name}</p>
                    <p className="tabular text-[13px] text-muted">{formatAED(item.price)} {item.status !== 'active' ? <StatusChip status={item.status as 'draft'} /> : null}</p>
                  </ProductLink>
                </li>
              );
            })}
          </ul>
        </Panel>
        <Panel title="Recent changes" padded={false}>
          {d.recent.length ? (
            <ul className="divide-y divide-line">
              {d.recent.map((r, i) => (
                <li key={i} className="flex items-start justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="text-[14px]">{describe(r)}</p>
                    <p className="truncate text-[12px] text-muted">{r.actor_email ?? 'System'}</p>
                  </div>
                  <time className="shrink-0 text-[12px] text-muted" dateTime={r.created_at}>{relativeFromNow(r.created_at)}</time>
                </li>
              ))}
            </ul>
          ) : <p className="px-5 py-6 text-muted">No changes yet.</p>}
        </Panel>
      </div>
    </>
  );
}
