import { Suspense } from 'react';
import type { Metadata } from 'next';
import { MenuPage } from '@/features/public-menu/components/MenuPage';
import { MenuSkeleton } from '@/features/public-menu/components/MenuStates';
import { getBranchMenu } from '@/features/public-menu/api/getBranchMenu';

type Props = { params: Promise<{ branch: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { branch } = await params;
  const data = await getBranchMenu(branch, 'ar').catch(() => null);
  if (!data) return {};
  return {
    title: data.branch.name,
    alternates: { canonical: '/ar/' + branch, languages: { en: '/' + branch, ar: '/ar/' + branch } },
  };
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<MenuSkeleton />}>
      <MenuPage params={params} locale="ar" />
    </Suspense>
  );
}
