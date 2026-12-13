import 'server-only';
import { headers } from 'next/headers';
import { menuBaseUrl, originFromHeaders } from '../utils';

/** Base URL for public menus. Reads request headers, so call it inside <Suspense>. */
export async function getMenuBase(): Promise<string> {
  const h = await headers();
  return menuBaseUrl(process.env.NEXT_PUBLIC_MENU_BASE_URL, originFromHeaders((name) => h.get(name)));
}
