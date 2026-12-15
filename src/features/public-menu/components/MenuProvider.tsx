'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Dictionary } from '@/i18n/dictionaries';
import type { MenuData } from '../types';
import { useMenuEvents, type MenuEvents } from '../hooks/useMenuEvents';

/** `origin` is the element that was tapped, so the sheet can grow out of it (useSharedEntrance). */
type Sheet = { kind: 'product' | 'offer' | 'branch' | 'photos' | 'search'; id: string; origin?: HTMLElement | null } | null;

type MenuContextValue = {
  data: MenuData;
  t: Dictionary;
  sheet: Sheet;
  open: (kind: NonNullable<Sheet>['kind'], id: string, origin?: HTMLElement | null) => void;
  close: () => void;
  track: MenuEvents['track'];
};

const MenuContext = createContext<MenuContextValue | null>(null);

export function useMenu(): MenuContextValue {
  const ctx = useContext(MenuContext);
  if (!ctx) throw new Error('useMenu must be used inside <MenuProvider>');
  return ctx;
}

/**
 * Holds which sheet is open. Opening pushes a history entry so the phone's back
 * button closes the sheet instead of leaving the menu.
 */
export function MenuProvider({ data, t, children }: { data: MenuData; t: Dictionary; children: ReactNode }) {
  const [sheet, setSheet] = useState<Sheet>(null);
  const pushed = useRef(false);
  const { track } = useMenuEvents(data.branch.id, data.locale);

  useEffect(() => {
    const onPop = () => {
      pushed.current = false;
      setSheet(null);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const open = useCallback<MenuContextValue['open']>(
    (kind, id, origin) => {
      setSheet({ kind, id, origin });
      if (kind === 'product') track({ event_type: 'product_view', product_id: id });
      if (!pushed.current) {
        window.history.pushState({ msmSheet: true }, '');
        pushed.current = true;
      }
    },
    [track],
  );

  const close = useCallback(() => {
    setSheet(null);
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    }
  }, []);

  const value = useMemo(() => ({ data, t, sheet, open, close, track }), [data, t, sheet, open, close, track]);
  return <MenuContext.Provider value={value}>{children}</MenuContext.Provider>;
}
