import type { CSSProperties, ReactNode } from 'react';
import { BrandLockup, Monogram } from '@/components/brand/Monogram';
import { fontStyle } from '@/lib/fonts';

/**
 * Frame for sign-in, MFA and password screens: the brand on a deep green field with the arch
 * motif, and one cream card holding the form. These screens use the brand display face
 * (the dashboard itself stays in one plain family).
 */
export function AuthCard({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <main
      id="admin-main"
      style={fontStyle('en', 'brand') as CSSProperties}
      className="on-dark relative isolate grid min-h-dvh place-items-center overflow-hidden bg-brand-deep px-4 py-10 text-brand-contrast"
    >
      <Monogram className="pointer-events-none absolute -bottom-[18vh] start-1/2 -z-10 h-[120vh] w-auto -translate-x-1/2 opacity-[0.06]" />
      <div className="w-full max-w-[440px]">
        <BrandLockup name="Maison Samira Maatouk" tagline="Menu admin" size="md" className="animate-fade" />
        <div className="on-light animate-rise mt-8 rounded-[20px] bg-surface p-6 text-ink shadow-[var(--shadow-raised)] sm:p-9">
          <h1 className="text-[30px]">{title}</h1>
          {description ? <p className="mt-1.5 text-muted">{description}</p> : null}
          <div className="mt-6">{children}</div>
        </div>
        <p className="mx-auto mt-7 max-w-[34ch] text-center text-[13px] text-brand-contrast/65">
          One menu for every branch, kept right from one place.
        </p>
      </div>
    </main>
  );
}
