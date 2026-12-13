'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Archive } from 'lucide-react';
import { ConfirmDialog } from '@/components/admin/Dialog';
import { useAction } from '@/components/admin/useAction';
import { Button } from '@/components/ui/Button';
import { archiveProduct } from '../actions';

/** Archive with a confirmation that says exactly what happens. */
export function ArchiveProductButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const archive = useAction(archiveProduct, { onSuccess: () => { setOpen(false); router.push('/admin/products'); } });
  return (
    <>
      <Button variant="ghost" className="text-danger" onClick={() => setOpen(true)} icon={<Archive className="size-4" aria-hidden />}>Archive</Button>
      <ConfirmDialog open={open} onOpenChange={setOpen} title={`Archive ${name}?`} confirmLabel="Archive product" loading={archive.pending}
        body="It disappears from every branch menu. Branch prices are kept." onConfirm={() => archive.run(id)} />
    </>
  );
}
