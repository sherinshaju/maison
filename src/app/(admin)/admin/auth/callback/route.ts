import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';

const OTP_TYPES: EmailOtpType[] = ['invite', 'recovery', 'magiclink', 'email', 'signup', 'email_change'];

// Turns links from Supabase auth emails into a session:
//  - PKCE links (?code=…) from password resets started in the browser
//  - token-hash links (?token_hash=…&type=invite|recovery) — set the Invite and Reset Password
//    email templates to: {{ .SiteURL }}/admin/auth/callback?token_hash={{ .TokenHash }}&type=invite&next=/admin/reset-password
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const nextParam = url.searchParams.get('next') ?? '/admin';
  const next = nextParam.startsWith('/admin') && !nextParam.startsWith('//') ? nextParam : '/admin';
  const supabase = await createClient();

  const code = url.searchParams.get('code');
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }

  const tokenHash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type') as EmailOtpType | null;
  if (tokenHash && type && OTP_TYPES.includes(type)) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }

  return NextResponse.redirect(new URL('/admin/login', url.origin));
}
