'use client';

import { startTransition, useOptimistic } from 'react';
import { toast } from 'sonner';
import { Panel } from '@/components/admin/Display';
import { Switch } from '@/components/admin/Switch';
import { updateMenuSetting } from '../actions';
import { MENU_SETTINGS, type MenuSettingKey, type MenuSettings } from '../keys';

/** Live-saving switches; the switch flips at once and rolls back if the save fails. */
export function MenuSettingsPanel({ settings }: { settings: MenuSettings }) {
  const [optimistic, setOptimistic] = useOptimistic(settings, (state, change: { key: MenuSettingKey; value: boolean }) => ({ ...state, [change.key]: change.value }));

  function change(key: MenuSettingKey, value: boolean) {
    startTransition(async () => {
      setOptimistic({ key, value });
      const res = await updateMenuSetting({ key, value });
      if (res.ok) toast.success(res.message ?? 'Saved.');
      else toast.error(res.message, { description: res.referenceId ? `Reference ${res.referenceId}` : undefined });
    });
  }

  return (
    <Panel title="Menu display" padded={false}>
      <ul className="divide-y divide-line">
        {MENU_SETTINGS.map((s) => {
          const on = optimistic[s.key];
          return (
            <li key={s.key} className="flex items-start justify-between gap-4 px-5 py-4">
              <div>
                <p id={`setting-${s.key}`} className="font-medium">{s.label}</p>
                <p className="mt-0.5 text-[13px] text-muted" aria-live="polite">{on ? s.on : s.off}</p>
              </div>
              <Switch checked={on} onCheckedChange={(v) => change(s.key, v)} label={s.label} />
            </li>
          );
        })}
      </ul>
      <p className="border-t border-line px-5 py-3 text-[12px] text-muted">Applies to every branch menu, in English and Arabic.</p>
    </Panel>
  );
}
