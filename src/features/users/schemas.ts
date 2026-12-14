import * as yup from 'yup';
import { optionalText } from '@/lib/validation';
import { passwordProblem } from './password';

// Shared by the Users forms and server actions (the server re-checks the role's scope from the database).
const branchIds = yup.array(yup.string().uuid().required()).max(50).default([])
  .test('needs-branch', 'Choose at least one branch for this role', function (value) {
    const scope = (this.parent as { roleScope?: string }).roleScope;
    return scope !== 'branch' || (value?.length ?? 0) > 0;
  });

export const editUserSchema = yup.object({
  userId: yup.string().uuid().required(),
  fullName: optionalText(80).default(''),
  roleId: yup.string().uuid('Choose a role').required('Choose a role'),
  /** Client hint only; the server looks the scope up itself. */
  roleScope: yup.mixed<'global' | 'branch'>().oneOf(['global', 'branch']).optional(),
  branchIds,
  status: yup.mixed<'active' | 'disabled'>().oneOf(['active', 'disabled']).required(),
});
export type EditUserForm = yup.InferType<typeof editUserSchema>;

export const inviteUserSchema = yup.object({
  email: yup.string().trim().lowercase().email('Enter a full email address, e.g. name@msm.ae').max(254).required('Enter their email address'),
  fullName: optionalText(80).default(''),
  roleId: yup.string().uuid('Choose a role').required('Choose a role'),
  roleScope: yup.mixed<'global' | 'branch'>().oneOf(['global', 'branch']).optional(),
  branchIds,
});
export type InviteUserForm = yup.InferType<typeof inviteUserSchema>;

/** Add a person: with a temporary password (works without email set-up) or by invite email. */
export const addUserSchema = inviteUserSchema.shape({
  method: yup.mixed<'password' | 'email'>().oneOf(['password', 'email']).default('password'),
  password: yup.string().default('').when('method', {
    is: 'password',
    then: (s) => s.required('Enter or generate a temporary password')
      .test('strong', '', function (value) {
        const problem = passwordProblem(value ?? '', (this.parent as { email?: string }).email ?? '');
        return problem ? this.createError({ message: problem }) : true;
      }),
  }),
});
export type AddUserForm = yup.InferType<typeof addUserSchema>;

export const tempPasswordSchema = yup.object({
  userId: yup.string().uuid().required(),
  password: yup.string().required('Enter or generate a temporary password')
    .test('strong', '', function (value) {
      const problem = passwordProblem(value ?? '');
      return problem ? this.createError({ message: problem }) : true;
    }),
});

export const matrixSchema = yup.object({
  changes: yup.array(yup.object({
    roleId: yup.string().uuid().required(),
    permissionKey: yup.string().matches(/^[a-z_]+\.[a-z_]+$/).required(),
    granted: yup.boolean().required(),
  })).min(1, 'Nothing to save').max(500).required(),
});

export const MANUAL_INVITE = 'Email invites need the Supabase secret key on the server. Add them with a temporary password instead.';
