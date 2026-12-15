import { notFound, permanentRedirect } from 'next/navigation';
import { getDictionary } from '@/i18n/dictionaries';
import { menuPath, type Locale } from '@/i18n/config';
import { getBranchMenu, getCurrentSlug } from '../api/getBranchMenu';
import { MenuProvider } from './MenuProvider';
import { MenuHeader } from './MenuHeader';
import { BannerCarousel } from './BannerCarousel';
import { CategoryBar, CategoryTiles } from './CategoryNav';
import { OfferSheet, OffersRow } from './Offers';
import { Favourites, MenuSections } from './MenuSections';
import { ProductSheet } from './ProductSheet';
import { BranchSheet, MenuFooter, ReviewCard } from './BranchInfo';
import { PhotoViewer } from './PhotoViewer';
import { SearchField } from './SearchEntry';
import { SearchSheet } from './SearchSheet';
import { RevealObserver } from './RevealObserver';

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Server entry for a branch menu. Wrapped in <Suspense> by the route (Cache Components). */
export async function MenuPage({ params, locale }: { params: Promise<{ branch: string }>; locale: Locale }) {
  const { branch: slug } = await params;
  if (!SLUG.test(slug)) notFound();

  const data = await getBranchMenu(slug, locale);
  if (!data) {
    const current = await getCurrentSlug(slug);
    if (current) permanentRedirect(menuPath(current, locale));
    notFound();
  }
  const t = getDictionary(locale);

  return (
    <MenuProvider data={data} t={t}>
      <MenuHeader />
      <main id="menu">
        <BannerCarousel />
        <SearchField />
        <CategoryTiles />
        <OffersRow />
        <Favourites />
        <CategoryBar />
        <MenuSections />
        <ReviewCard />
      </main>
      <MenuFooter />
      <ProductSheet />
      <SearchSheet />
      <OfferSheet />
      <BranchSheet />
      <PhotoViewer />
      <RevealObserver />
    </MenuProvider>
  );
}
