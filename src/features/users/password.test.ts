import { describe, expect, it } from 'vitest';
import { generateTempPassword, passwordProblem } from './password';
import { addUserSchema } from './schemas';

const ROLE = '7d3c1f4e-2b4a-4c1d-9a2f-1e5b6c7d8e9f';

describe('generateTempPassword', () => {
  it('makes 14 characters that pass our own strength rule, without look-alike characters', () => {
    for (let i = 0; i < 50; i++) {
      const p = generateTempPassword();
      expect(p).toHaveLength(14);
      expect(passwordProblem(p)).toBeNull();
      expect(p).not.toMatch(/[0O1lI]/);
    }
  });
});

describe('passwordProblem', () => {
  it('explains short, letter-only, and email-based passwords', () => {
    expect(passwordProblem('Ab1')).toMatch(/10 characters/);
    expect(passwordProblem('onlyletterspass')).toMatch(/letters and numbers/);
    expect(passwordProblem('sarah2026secure', 'sarah@msm.ae')).toMatch(/email name/);
    expect(passwordProblem('Kq7mPz4wRt9v')).toBeNull();
  });
});

describe('addUserSchema', () => {
  const base = { email: 'New.Person@MSM.ae', fullName: '', roleId: ROLE, roleScope: 'global' as const, branchIds: [] };

  it('needs a strong temporary password when adding with a password', async () => {
    await expect(addUserSchema.validate({ ...base, method: 'password', password: 'short' })).rejects.toThrow(/10 characters/);
    const ok = await addUserSchema.validate({ ...base, method: 'password', password: 'Kq7mPz4wRt9v' });
    expect(ok.email).toBe('new.person@msm.ae');
  });

  it('needs no password for an email invite', async () => {
    await expect(addUserSchema.validate({ ...base, method: 'email', password: '' })).resolves.toMatchObject({ method: 'email' });
  });

  it('needs a branch for branch roles', async () => {
    await expect(addUserSchema.validate({ ...base, roleScope: 'branch', method: 'email' })).rejects.toThrow(/at least one branch/);
  });
});

describe('tempPasswordSchema', () => {
  it('accepts a generated password and rejects a weak one', async () => {
    const { tempPasswordSchema } = await import('./schemas');
    const userId = '7d3c1f4e-2b4a-4c1d-9a2f-1e5b6c7d8e9f';
    await expect(tempPasswordSchema.validate({ userId, password: generateTempPassword() })).resolves.toBeTruthy();
    await expect(tempPasswordSchema.validate({ userId, password: 'abc' })).rejects.toThrow(/10 characters/);
  });
});
