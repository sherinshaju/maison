'use client';

import { useState } from 'react';

/** True once a value differs from what it was on first render (drives the price / sold-out swap). */
export function useChangedSinceMount<T>(value: T): boolean {
  const [initial] = useState(value);
  return initial !== value;
}
