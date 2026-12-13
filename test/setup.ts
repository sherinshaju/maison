import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// RTL only auto-cleans with Vitest globals on; do it explicitly.
afterEach(() => cleanup());
