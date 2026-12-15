import { describe, expect, it, vi, beforeAll } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fixture from '../../../../test/fixtures/menu-fixture.json';
import { getDictionary } from '@/i18n/dictionaries';
import type { MenuData } from '../types';
import { MenuProvider, useMenu } from './MenuProvider';
import { ProductRow } from './ProductRow';

vi.mock('next/image', () => ({ default: (props: { alt: string }) => <span role="img" aria-label={props.alt} /> }));

beforeAll(() => {
  // Analytics transport — not under test.
  Object.defineProperty(navigator, 'sendBeacon', { value: () => true, configurable: true });
});

const en = fixture.en as unknown as MenuData;
const ar = fixture.ar as unknown as MenuData;

function Probe() {
  const { sheet } = useMenu();
  return <output data-testid="sheet">{sheet ? `${sheet.kind}:${sheet.id}` : 'none'}</output>;
}

function renderRow(data: MenuData, slug: string) {
  const product = data.products.find((p) => p.slug === slug)!;
  return render(
    <MenuProvider data={data} t={getDictionary(data.locale)}>
      <ProductRow product={product} />
      <Probe />
    </MenuProvider>,
  );
}

describe('ProductRow', () => {
  it('shows the effective branch price (custom price wins)', () => {
    renderRow(en, 'cappuccino');
    expect(screen.getByText(/AED\s?24/)).toBeInTheDocument();
  });

  it('marks sold-out items and says so to screen readers', () => {
    renderRow(en, 'kunafa');
    expect(screen.getByText('Sold out')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Kunafa, Sold out/ })).toBeInTheDocument();
  });

  it('opens the product sheet on tap', async () => {
    renderRow(en, 'latte');
    await userEvent.click(screen.getByRole('button', { name: /Latte/ }));
    expect(screen.getByTestId('sheet')).toHaveTextContent('product:p-latte');
  });

  it('renders Arabic names and Arabic sold-out text', () => {
    renderRow(ar, 'kunafa');
    expect(screen.getByText('كنافة')).toBeInTheDocument();
    expect(screen.getByText('نفدت الكمية')).toBeInTheDocument();
  });

  it('ends every row in the same square: photo, or the logo placeholder when there is none', () => {
    const { container, unmount } = renderRow(en, 'cappuccino');
    expect(container.querySelector('[data-shared="image"]')).toHaveClass('size-20');
    unmount();
    const noPhoto = renderRow(en, 'eggs-benedict');
    expect(noPhoto.container.querySelector('[data-shared="image"]')).toBeNull();
    expect(noPhoto.container.querySelector('span[aria-hidden].size-20 .msm-logo')).not.toBeNull();
  });

  it('opens the photo viewer when the photo is held, without also opening the product', () => {
    vi.useFakeTimers();
    try {
      const { container } = renderRow(en, 'cappuccino');
      const photo = container.querySelector('[data-shared="image"]')!;
      fireEvent.pointerDown(photo, { clientX: 10, clientY: 10 });
      act(() => { vi.advanceTimersByTime(500); });
      fireEvent.pointerUp(photo);
      fireEvent.click(photo);
      expect(screen.getByTestId('sheet')).toHaveTextContent('photos:p-cappuccino');
    } finally {
      vi.useRealTimers();
    }
  });

  it('treats a quick tap on the photo as a normal tap on the row', () => {
    const { container } = renderRow(en, 'cappuccino');
    const photo = container.querySelector('[data-shared="image"]')!;
    fireEvent.pointerDown(photo, { clientX: 10, clientY: 10 });
    fireEvent.pointerUp(photo);
    fireEvent.click(photo);
    expect(screen.getByTestId('sheet')).toHaveTextContent('product:p-cappuccino');
  });
});
