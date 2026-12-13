import type { ReactNode } from 'react';
import { BrandLockup } from '@/components/brand/Monogram';

/** Frame for sign-in, MFA and password screens. */
export function AuthCard({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <main id="admin-main" className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-brand to-brand-deep p-12 text-brand-contrast lg:flex">
        <BrandLockup name="Maison Samira Maatouk" tagline="The Art of the Blend" size="lg" className="items-start text-start" />
        <div>
          <p className="max-w-md font-display text-[34px] leading-tight">One menu for every branch, kept right from one place.</p>
          <p className="mt-3 max-w-md text-brand-contrast/70">Products, prices, offers and QR codes for all seven branches.</p>
        </div>
      </div>
      <div className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 rounded-[var(--radius-card)] bg-brand px-6 py-6 lg:hidden">
            <BrandLockup name="Maison Samira Maatouk" tagline="Menu admin" size="sm" />
          </div>
          <h1 className="text-[32px]">{title}</h1>
          {description ? <p className="mt-1 text-muted">{description}</p> : null}
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </main>
  );
}
