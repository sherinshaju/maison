// Temporary passwords for people added by an admin. No look-alike characters (0/O, 1/l/I) so they
// can be read out or typed from a message without mistakes.
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER = 'abcdefghijkmnopqrstuvwxyz';
const DIGIT = '23456789';
const SYMBOL = '!@#$%*?';
const ALL = UPPER + LOWER + DIGIT + SYMBOL;

type RandomFill = (buf: Uint32Array) => Uint32Array;
const defaultRandom: RandomFill = (buf) => crypto.getRandomValues(buf);

/** 14 characters with at least one of each kind, in random order. */
export function generateTempPassword(length = 14, random: RandomFill = defaultRandom): string {
  const n = Math.max(12, length);
  const nums = random(new Uint32Array(n * 2));
  const pick = (set: string, i: number) => set[nums[i] % set.length];
  const chars = [pick(UPPER, 0), pick(LOWER, 1), pick(DIGIT, 2), pick(SYMBOL, 3)];
  for (let i = 4; i < n; i++) chars.push(pick(ALL, i));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = nums[n + i] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

/** Plain-English reason a password is too weak, or null when it's fine. */
export function passwordProblem(password: string, email = ''): string | null {
  if (password.length < 10) return 'Use at least 10 characters';
  if (password.length > 72) return 'Keep it under 72 characters';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Mix letters and numbers';
  const local = email.split('@')[0]?.toLowerCase();
  if (local && local.length >= 4 && password.toLowerCase().includes(local)) return 'Don’t include the email name in the password';
  if (/^(.)\1+$/.test(password) || /password|123456|qwerty/i.test(password)) return 'Choose something harder to guess';
  return null;
}
