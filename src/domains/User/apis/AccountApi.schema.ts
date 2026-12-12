import { z } from 'zod';

import {
  createPageResponseSchema,
  EpochMillisSchema,
  JavaLongIdSchema,
  NonBlankStringSchema,
  NullableStringSchema,
  PageApiRequestSchema,
} from '@/apis/schema';

import { USER_INVITE_STATUS } from '../enum';
import {
  UserDegreeLevelApiSchema,
  UserDisplayApiSchema,
  UserSexApiSchema,
} from './UserInformationApi.schema';

export const ChangeUserInfoApiRequestSchema = z.strictObject({
  nickname: z.string().optional(),
  avatar: z.string().optional(),
  realName: z.string().optional(),
});

export const ChangeUserProfileApiRequestSchema = z.strictObject({
  sex: UserSexApiSchema.nullable().optional(),
  inviteCode: NullableStringSchema.optional(),
  university: NullableStringSchema.optional(),
  college: NullableStringSchema.optional(),
  major: NullableStringSchema.optional(),
  className: NullableStringSchema.optional(),
  enrollmentYear: z.number().int().nullable().optional(),
  degreeLevel: UserDegreeLevelApiSchema.nullable().optional(),
  academicTitle: NullableStringSchema.optional(),
});

export const AddFeedbackApiRequestSchema = z.strictObject({
  content: NonBlankStringSchema,
  contact: NonBlankStringSchema,
  imageUrl: z.string().max(1024).optional(),
  bugReport: z.boolean(),
  suggestion: z.boolean(),
  consultation: z.boolean(),
  complaint: z.boolean(),
  other: z.boolean(),
});

export const ListUserInviteRecordsApiRequestSchema = PageApiRequestSchema;

export const UserInviteStatusApiSchema = z.enum(
  USER_INVITE_STATUS.options.map((option) => option.value)
);

export const UserInviteRecordApiSchema = z.object({
  id: JavaLongIdSchema,
  inviteeUserId: JavaLongIdSchema,
  inviteeDisplay: UserDisplayApiSchema.nullable(),
  status: UserInviteStatusApiSchema,
  createTime: EpochMillisSchema,
  rewardTime: EpochMillisSchema.nullable(),
});

export const ListUserInviteRecordsApiResponseSchema =
  createPageResponseSchema(UserInviteRecordApiSchema);

export type ChangeUserInfoApiRequest = z.infer<typeof ChangeUserInfoApiRequestSchema>;
export type ChangeUserProfileApiRequest = z.infer<typeof ChangeUserProfileApiRequestSchema>;
export type AddFeedbackApiRequest = z.infer<typeof AddFeedbackApiRequestSchema>;
export type ListUserInviteRecordsApiRequest = z.infer<typeof ListUserInviteRecordsApiRequestSchema>;
export type UserInviteStatusApiValue = z.infer<typeof UserInviteStatusApiSchema>;
export type UserInviteRecordApiResponse = z.infer<typeof UserInviteRecordApiSchema>;
export type ListUserInviteRecordsApiResponse = z.infer<
  typeof ListUserInviteRecordsApiResponseSchema
>;
