import { describe, expect, it, vi, beforeAll } from 'vitest';
import { render, screen } from '@testing-library/react';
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
});
