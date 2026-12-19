import type { IdentityType, UserStatus, UserVerificationMode } from '@/domains/User';

export interface AdminUser {
  id: string;
  username: string;
  nickname?: string;
  realName?: string;
  avatar?: string;
  identityType?: IdentityType;
  campusNo?: string;
  email?: string;
  mobile?: string;
  verificationMode?: UserVerificationMode | null;
  verificationProviderCode?: string;
  status: UserStatus;
  createTime?: number;
  updateTime?: number;
}
