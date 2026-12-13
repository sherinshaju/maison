import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { AlertTriangle } from 'lucide-react';
import { EmptyState, PageHeader, Skeleton } from '@/components/admin/Display';
import { Forbidden } from '@/features/admin-shell/components/Forbidden';
import { getSettingsData, type SettingsData } from '@/features/settings/api/getSettings';
import { MenuSettingsPanel } from '@/features/settings/components/MenuSettingsPanel';
import { TermList } from '@/features/settings/components/TermList';
import { getAdminUser } from '@/lib/auth/session';
import { toAppError } from '@/lib/errors';

export const metadata = { title: 'Settings' };

async function Content() {
  const user = await getAdminUser();
  if (!user) redirect('/admin/login');
  if (!user.permissions.has('settings.manage')) return <Forbidden what="Settings" />;
  const result = await getSettingsData().then(
    (data): { data: SettingsData; error: null } => ({ data, error: null }),
    (err: unknown) => ({ data: null, error: toAppError(err).userMessage }),
  );
  if (!result.data) return <EmptyState icon={AlertTriangle} title="Couldn’t load settings" body={`${result.error} Refresh the page to try again.`} />;
  const { settings, labels, allergens } = result.data;
  return (
    <div className="space-y-5">
      <MenuSettingsPanel settings={settings} />
      <div className="grid gap-5 xl:grid-cols-2">
        <TermList kind="label" title="Dietary labels" terms={labels}
          description="Badges guests see on products, like Vegan or Spicy. Renaming one updates every product that uses it." />
        <TermList kind="allergen" title="Allergens" terms={allergens}
          description="Listed on each product’s details. Keep names short and clear in both languages." />
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="How every branch menu looks and the lists used on products." />
      <Suspense fallback={<div className="space-y-5"><Skeleton className="h-64" /><div className="grid gap-5 xl:grid-cols-2"><Skeleton className="h-96" /><Skeleton className="h-96" /></div></div>}>
        <Content />
      </Suspense>
    </>
  );
}
