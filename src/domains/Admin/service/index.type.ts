import type { AdminUser } from '@/domains/Admin';
import type {
  DegreeLevel,
  IdentityType,
  Sex,
  UserProfileInfo,
  UserStatus,
  UserVerificationMode,
} from '@/domains/User';

export interface IAdminService {
  createUser(params: CreateAdminUserRequest): Promise<string>;
  fetchUserList(params: FetchAdminUserListRequest): Promise<FetchAdminUserListResponse>;
  getUserInfo(params: GetAdminUserInfoRequest): Promise<GetAdminUserInfoResponse>;
  changeUserInfo(params: ChangeAdminUserInfoRequest): Promise<void>;
  changeUserProfile(params: ChangeAdminUserProfileRequest): Promise<void>;
  resetPassword(params: ResetAdminUserPasswordRequest): Promise<void>;
}

export interface FetchAdminUserListRequest {
  page: number;
  size: number;
  keyword: string;
  status?: UserStatus;
  identityType?: IdentityType;
}

export interface FetchAdminUserListResponse {
  users: AdminUser[];
  total: number;
  page: number;
  size: number;
  totalPage: number;
}

export interface GetAdminUserInfoRequest {
  userId: string;
}

export interface GetAdminUserInfoResponse {
  userProfile: UserProfileInfo;
}

export interface CreateAdminUserRequest {
  username: string;
  password?: string;
  identityType: IdentityType;
  status: UserStatus;
  nickname?: string;
  realName?: string;
  campusNo?: string;
  email?: string;
  mobile?: string;
  verificationMode?: UserVerificationMode;
}

export interface ChangeAdminUserInfoRequest {
  userId: string;
  username?: string;
  campusNo?: string;
  verificationMode?: UserVerificationMode;
  nickname?: string;
  realName?: string;
  avatar?: string;
  email?: string | null;
  mobile?: string | null;
  status?: UserStatus;
  identityType?: IdentityType;
}

export interface ChangeAdminUserProfileRequest {
  userId: string;
  sex?: Sex;
  university?: string | null;
  college?: string;
  major?: string;
  className?: string;
  enrollmentYear?: string;
  degreeLevel?: DegreeLevel;
  academicTitle?: string;
}

export interface ResetAdminUserPasswordRequest {
  userId: string;
  newPassword?: string;
}
