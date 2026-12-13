'use client';

import { useEffect, useState } from 'react';
import { Copy, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/admin/Dialog';
import { useAction } from '@/components/admin/useAction';
import { Button } from '@/components/ui/Button';
import { regenerateQr } from '../actions';

/** Copies the permanent menu link. */
export function CopyLinkButton({ url }: { url: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link copied.');
    } catch {
      toast.error('Couldn’t copy. Select the link and copy it by hand.');
    }
  }
  return (
    <Button variant="secondary" size="sm" className="min-h-11" onClick={() => void copy()} icon={<Copy className="size-3.5" aria-hidden />}>
      Copy link
    </Button>
  );
}

/** Re-renders the artwork (new version). Never changes the link. */
export function RegenerateButton({ branchId, branchName }: { branchId: string; branchName: string }) {
  const [open, setOpen] = useState(false);
  const action = useAction(regenerateQr, { onSuccess: () => setOpen(false) });
  return (
    <>
      <Button variant="ghost" size="sm" className="min-h-11" onClick={() => setOpen(true)} icon={<RefreshCw className="size-3.5" aria-hidden />}>
        Regenerate
      </Button>
      <ConfirmDialog open={open} onOpenChange={setOpen} tone="primary" title="Regenerate QR code" confirmLabel="Regenerate" loading={action.pending}
        onConfirm={() => void action.run({ branchId })}
        body={<>This makes a fresh copy of the QR artwork for {branchName} and raises its version number. The link inside it stays the same, so codes already printed keep working.</>} />
    </>
  );
}

/** Streams arrive after the browser tried #slug, so scroll to it once the cards are in. */
export function ScrollToHash() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    el.focus({ preventScroll: true });
  }, []);
  return null;
}
