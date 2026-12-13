import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { BrandLockup } from '@/components/brand/Monogram';
import { getDictionary } from '@/i18n/dictionaries';
import { menuPath, type Locale } from '@/i18n/config';
import { getPublicBranches } from '../api/getBranches';

const copy = {
  en: { title: 'Choose your branch', body: 'Scanning the QR code at your table opens the right menu automatically.', other: 'العربية', otherHref: '/ar' },
  ar: { title: 'اختر الفرع', body: 'يفتح رمز QR على طاولتك قائمة الفرع الصحيح تلقائيًا.', other: 'English', otherHref: '/' },
};

/** Root page for visitors who arrive without a QR code. */
export async function BranchDirectory({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const c = copy[locale];
  const branches = await getPublicBranches(locale);
  return (
    <div className="min-h-dvh">
      <header className="bg-brand px-4 pb-10 pt-12 text-brand-contrast">
        <BrandLockup name={t.brand.name} tagline={t.brand.tagline} size="lg" />
      </header>
      <main id="menu" className="mx-auto -mt-6 max-w-2xl px-4 pb-16">
        <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5 shadow-[var(--shadow-raised)] sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-[28px]">{c.title}</h1>
              <p className="mt-1 max-w-[52ch] text-muted">{c.body}</p>
            </div>
            <a href={c.otherHref} hrefLang={locale === 'ar' ? 'en' : 'ar'} className="press shrink-0 rounded-full px-3 py-2 font-medium text-brand underline-offset-4 hover:underline">
              {c.other}
            </a>
          </div>
          <ul className="mt-5 divide-y divide-line">
            {branches.map((b) => (
              <li key={b.slug}>
                <Link href={menuPath(b.slug, locale)} className="press flex items-center gap-3 py-3.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold-soft text-brand">
                    <MapPin className="size-[18px]" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-medium">{b.name}</span>
                    {b.address ? <span className="block text-[13px] text-muted">{b.address}</span> : null}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </div>
  );
}
