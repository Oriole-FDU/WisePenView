import { mockPage, mockResponse } from '@/domains/_shared/mock/response';
import { IDENTITY, USER_STATUS } from '@/domains/User';
import { createError } from '@/utils/error';

import type { AdminUserApi as AdminUserApiContract } from '../apis/AdminUserApi';
import type { AdminUserApiModel, GetAdminUserInfoApiResponse } from '../apis/AdminUserApi.schema';
import mockdata from './mockdata.json';

const users: AdminUserApiModel[] = structuredClone(mockdata.users).map((user) => ({
  userId: user.userId,
  username: user.username,
  nickname: user.nickname,
  realName: user.realName,
  avatar: user.avatar,
  identityType: Number(user.identityType) as 1 | 2 | 3,
  campusNo: user.campusNo,
  email: user.email,
  mobile: user.mobile,
  verificationMode: user.verificationMode as AdminUserApiModel['verificationMode'],
  verificationProviderCode: null,
  userStatus: user.status as AdminUserApiModel['userStatus'],
  createTime: Date.parse(user.createTime),
  updateTime: Date.parse(user.updateTime),
}));

const blankProfile = (userId: string): GetAdminUserInfoApiResponse => ({
  userId,
  sex: null,
  inviteCode: null,
  university: null,
  college: null,
  major: null,
  className: null,
  enrollmentYear: null,
  degreeLevel: null,
  academicTitle: null,
  createTime: users[0].createTime,
  updateTime: users[0].updateTime,
});

const profiles = new Map(users.map((user) => [user.userId, blankProfile(user.userId)]));
let nextId = 9000000000000000000n;

function checkDuplicates(username?: string | null, campusNo?: string | null, id?: string) {
  if (username && users.some((user) => user.userId !== id && user.username === username)) {
    throw createError({ source: 'api', code: 3211 });
  }
  if (
    campusNo &&
    users.some(
      (user) =>
        user.userId !== id && user.campusNo === campusNo && user.userStatus === USER_STATUS.NORMAL
    )
  ) {
    throw createError({ source: 'api', code: 3212 });
  }
}

export const AdminUserApi: typeof AdminUserApiContract = {
  getUserList: (params) => {
    const keyword = params.keyword.trim();
    const matches = users.filter(
      (user) =>
        (!params.identityType ||
          IDENTITY.getOption(user.identityType)?.key === params.identityType) &&
        (!params.userStatus || user.userStatus === params.userStatus) &&
        (!keyword ||
          user.realName?.includes(keyword) ||
          user.username === keyword ||
          user.campusNo === keyword ||
          user.userId === keyword)
    );
    return mockResponse(mockPage(matches, params));
  },
  getUserInfo: ({ userId }) => mockResponse(profiles.get(userId)!),
  createUser: async (request) => {
    checkDuplicates(request.username, request.campusNo);
    const userId = String(nextId++);
    const now = Date.now();
    users.unshift({
      userId,
      username: request.username,
      nickname: request.nickname ?? request.username,
      realName: request.realName ?? null,
      avatar: null,
      identityType: request.identityType,
      campusNo: request.campusNo ?? null,
      email: request.email ?? null,
      mobile: request.mobile ?? null,
      verificationMode: request.verificationMode ?? null,
      verificationProviderCode: null,
      userStatus: request.userStatus,
      createTime: now,
      updateTime: now,
    });
    profiles.set(userId, blankProfile(userId));
    return mockResponse(userId);
  },
  changeUserInfo: async ({ userId, ...patch }) => {
    const user = users.find((row) => row.userId === userId)!;
    checkDuplicates(patch.username, patch.campusNo, userId);
    const profile = profiles.get(userId)!;
    if (patch.identityType && patch.identityType !== user.identityType) {
      if (patch.identityType === IDENTITY.STUDENT) profile.academicTitle = null;
      if (patch.identityType === IDENTITY.TEACHER)
        Object.assign(profile, {
          major: null,
          className: null,
          enrollmentYear: null,
          degreeLevel: null,
        });
    }
    Object.assign(user, patch, { updateTime: Date.now() });
    return mockResponse(undefined);
  },
  changeUserProfile: async ({ userId, ...patch }) => {
    Object.assign(profiles.get(userId)!, patch, { updateTime: Date.now() });
    return mockResponse(undefined);
  },
  // 仅模拟请求完成，绝不在内存数据集中保存密码。
  resetPassword: () => mockResponse(undefined),
};
