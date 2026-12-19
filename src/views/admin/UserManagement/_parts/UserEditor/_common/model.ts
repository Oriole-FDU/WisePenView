import type {
  ChangeAdminUserInfoRequest,
  ChangeAdminUserProfileRequest,
  CreateAdminUserRequest,
} from '@/domains/Admin';
import { IDENTITY, USER_STATUS, USER_VERIFICATION } from '@/domains/User';

import type { EditTarget } from '../index.type';

export const accountText = [
  'username',
  'nickname',
  'realName',
  'campusNo',
  'email',
  'mobile',
] as const;
export const profileText = [
  'university',
  'college',
  'major',
  'className',
  'enrollmentYear',
  'academicTitle',
] as const;
export function initialDraft(target: EditTarget) {
  const user = target.kind === 'create' ? undefined : target.user;
  const profile = target.kind === 'profile' ? target.profile : undefined;
  return {
    username: user?.username ?? '',
    nickname: user?.nickname ?? '',
    realName: user?.realName ?? '',
    campusNo: user?.campusNo ?? '',
    email: user?.email ?? '',
    mobile: user?.mobile ?? '',
    identityType: user ? user.identityType : IDENTITY.STUDENT,
    status: user?.status ?? USER_STATUS.UNIDENTIFIED,
    verificationMode: user?.verificationMode ?? undefined,
    password: '',
    repeat: '',
    sex: profile?.sex,
    degreeLevel: profile?.degreeLevel,
    university: profile?.university ?? '',
    college: profile?.college ?? '',
    major: profile?.major ?? '',
    className: profile?.className ?? '',
    enrollmentYear: profile?.enrollmentYear ?? '',
    academicTitle: profile?.academicTitle ?? '',
  };
}
export type Draft = ReturnType<typeof initialDraft>;
export type Field = keyof Draft;
export function fieldsFor(target: EditTarget): Field[] {
  if (target.kind === 'reset') return ['password', 'repeat'];
  if (target.kind === 'profile') return ['sex', ...profileText, 'degreeLevel'];
  return [
    ...accountText,
    'identityType',
    'status',
    'verificationMode',
    ...(target.kind === 'create' ? (['password', 'repeat'] as const) : []),
  ];
}

export function issue(field: Field, draft: Draft, initial: Draft, target: EditTarget) {
  const raw = draft[field];
  const value = typeof raw === 'string' ? raw.trim() : '';
  const mode = draft.verificationMode;
  const creating = target.kind === 'create';
  const changed = raw !== initial[field];
  switch (field) {
    case 'username':
      if (!creating && !changed) return;
      if (!value) return 'required';
      if (!/^(?=.*[a-zA-Z])[a-zA-Z0-9_]{4,20}$/.test(value) || /^\d{5}XH\d{4}$/.test(value))
        return 'invalidName';
      break;
    case 'mobile':
      if (changed && value && !/^1[3-9]\d{9}$/.test(value)) return 'invalidMobile';
      break;
    case 'campusNo':
      if (mode === USER_VERIFICATION.CAMPUS_IDENTITY_PROVIDER && !value) return 'required';
      if (changed && value && !/^(\d{11}|\d{5}XH\d{4})$/.test(value)) return 'invalidCampus';
      break;
    case 'email':
      if (mode && !value) return 'required';
      if (changed && value && !/^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value))
        return 'invalidEmail';
      break;
    case 'verificationMode':
      if (
        (creating || draft.status !== initial.status || changed) &&
        draft.status === USER_STATUS.NORMAL &&
        !mode
      )
        return 'modeRequired';
      break;
    case 'status':
      if (
        (creating || changed || mode !== initial.verificationMode) &&
        mode &&
        draft.status === USER_STATUS.UNIDENTIFIED
      )
        return 'modeConflict';
      break;
    case 'enrollmentYear':
      if (!value && initial.enrollmentYear) return 'noClear';
      if (value && !/^\d{4}$/.test(value)) return 'invalidYear';
      break;
    case 'password':
      if (!raw && creating) return;
      if (!/^(?=.*[a-zA-Z])(?=.*\d).{8,}$/.test(draft.password)) return 'invalidPassword';
      break;
    case 'repeat':
      if (raw !== draft.password) return 'mismatch';
      break;
  }
}

export function createPayload(draft: Draft): CreateAdminUserRequest {
  const account: CreateAdminUserRequest = {
    username: draft.username.trim(),
    identityType: draft.identityType!,
    status: draft.status,
  };
  for (const key of accountText) if (draft[key].trim()) account[key] = draft[key].trim();
  if (draft.verificationMode) account.verificationMode = draft.verificationMode;
  if (draft.password) account.password = draft.password;
  return account;
}
export function accountPatch(
  userId: string,
  draft: Draft,
  initial: Draft
): ChangeAdminUserInfoRequest {
  const patch: ChangeAdminUserInfoRequest = { userId };
  for (const key of accountText)
    if (draft[key].trim() !== initial[key].trim()) patch[key] = draft[key].trim();
  if (draft.identityType !== initial.identityType) patch.identityType = draft.identityType;
  if (draft.status !== initial.status || draft.verificationMode !== initial.verificationMode)
    patch.status = draft.status;
  if (draft.verificationMode !== initial.verificationMode)
    patch.verificationMode = draft.verificationMode;
  return patch;
}
export function profilePatch(
  userId: string,
  draft: Draft,
  initial: Draft
): ChangeAdminUserProfileRequest {
  const patch: ChangeAdminUserProfileRequest = { userId };
  for (const key of profileText)
    if (draft[key].trim() !== initial[key].trim()) patch[key] = draft[key].trim();
  if (draft.sex !== initial.sex) patch.sex = draft.sex;
  if (draft.degreeLevel !== initial.degreeLevel) patch.degreeLevel = draft.degreeLevel;
  return patch;
}
