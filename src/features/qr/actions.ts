'use server';

import * as yup from 'yup';
import { AppError } from '@/lib/errors';
import { assertBranchAccess, requirePermission } from '@/lib/auth/guard';
import { check, runAction, validate } from '@/lib/actions';
import { refreshAdmin } from '@/lib/cache/revalidate';
import { createClient } from '@/lib/supabase/server';

const schema = yup.object({ branchId: yup.string().uuid().required() });

/**
 * "Regenerate" bumps the artwork version (spec §12). The encoded URL never changes,
 * so codes already printed keep working.
 */
export async function regenerateQr(input: { branchId: string }) {
  return runAction(async () => {
    const user = await requirePermission('qr.manage');
    const { branchId } = await validate(schema, input);
    assertBranchAccess(user, branchId);
    const supabase = await createClient();
    const current = check(await supabase.from('qr_codes').select('version').eq('branch_id', branchId).maybeSingle()) as { version: number } | null;
    if (!current) throw new AppError('NOT_FOUND');
    const next = current.version + 1;
    const rows = check(await supabase.from('qr_codes')
      .update({ version: next, generated_at: new Date().toISOString() })
      .eq('branch_id', branchId).eq('version', current.version).select('version'));
    if (!rows?.length) throw new AppError('CONFLICT', 'Someone else just regenerated this code. Refresh the page.');
    refreshAdmin();
    return { version: next };
  }, 'QR code regenerated. The link is unchanged.');
}
