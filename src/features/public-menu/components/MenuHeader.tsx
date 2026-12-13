'use client';

import { ChevronDown, MapPin } from 'lucide-react';
import { BrandLockup } from '@/components/brand/Monogram';
import { cn } from '@/components/ui/cn';
import { menuPath } from '@/i18n/config';
import { useMenu } from './MenuProvider';

/** Green brand header: lockup, branch pill (info, never a switcher — spec §18.4), language switch. */
export function MenuHeader() {
  const { data, t, open, track } = useMenu();
  const { branch, locale } = data;
  const other = locale === 'ar' ? 'en' : 'ar';

  return (
    <header className="relative isolate overflow-hidden bg-brand text-brand-contrast">
      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.07]"
        style={{ backgroundImage: 'radial-gradient(circle at 20% 0%, var(--gold) 0, transparent 45%), radial-gradient(circle at 90% 120%, var(--gold) 0, transparent 40%)' }}
        aria-hidden
      />
      <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 pb-4 pt-[max(env(safe-area-inset-top),1rem)] sm:px-6 sm:pb-5">
        <div className="hidden justify-start sm:flex">
          <BranchPill name={branch.name} label={t.menu.branchInfo} onClick={() => open('branch', branch.id)} />
        </div>
        <BrandLockup name={t.brand.name} tagline={t.brand.tagline} size="lg" className="col-start-2 animate-fade" />
        <div className="hidden justify-end sm:flex">
          <LanguageLink href={menuPath(branch.slug, other)} label={t.menu.languageLabel} text={t.menu.language}
            onClick={() => track({ event_type: 'language_switch' })} lang={other} />
        </div>
      </div>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 pb-4 sm:hidden">
        <BranchPill name={branch.name} label={t.menu.branchInfo} onClick={() => open('branch', branch.id)} />
        <LanguageLink href={menuPath(branch.slug, other)} label={t.menu.languageLabel} text={t.menu.language}
          onClick={() => track({ event_type: 'language_switch' })} lang={other} />
      </div>
    </header>
  );
}

function BranchPill({ name, label, onClick }: { name: string; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${name}. ${label}`}
      className={cn(
        'press inline-flex h-11 min-w-0 max-w-[70vw] items-center gap-2 rounded-full border border-gold/70 px-4',
        'text-[15px] font-medium text-brand-contrast transition-colors duration-[var(--dur-fast)] hover:bg-white/5',
      )}
    >
      <MapPin className="size-4 shrink-0 text-gold" aria-hidden />
      <span className="truncate">{name}</span>
      <ChevronDown className="size-4 shrink-0 text-gold" aria-hidden />
    </button>
  );
}

function LanguageLink({ href, label, text, onClick, lang }: {
  href: string; label: string; text: string; onClick: () => void; lang: string;
}) {
  return (
    <a
      href={href}
      onClick={onClick}
      hrefLang={lang}
      lang={lang}
      aria-label={label}
      className="press inline-flex h-11 items-center rounded-full px-3 text-[15px] font-medium text-gold underline-offset-4 hover:underline"
    >
      {text}
    </a>
  );
}
