import { z } from 'zod';

import {
  JavaLongIdSchema,
  JavaLongStringSchema,
  NonBlankStringSchema,
  NonEmptyStringSchema,
  NullableStringSchema,
  OpaqueIdSchema,
} from '@/apis/schema';
import { ResourceItemApiSchema, ResourceTypeApiSchema } from '@/domains/Resource';

export const MediaStatusApiSchema = z.enum([
  'UPLOADING',
  'UPLOADED',
  'PROCESSING',
  'REGISTERING_RES',
  'READY',
  'TRANSFER_TIMEOUT',
  'REGISTERING_RES_TIMEOUT',
  'FAILED',
]);

export const MediaUploadMetaApiSchema = z.object({
  resourceType: ResourceTypeApiSchema,
  originalFilename: NonEmptyStringSchema,
  sourceExtension: NonEmptyStringSchema,
  size: JavaLongStringSchema,
  uploaderId: JavaLongIdSchema,
  mountTargetTagId: NullableStringSchema,
});

export const MediaProcessStatusApiSchema = z.object({
  status: MediaStatusApiSchema,
  errorMessage: NullableStringSchema,
});

export const MediaResponseApiSchema = z.object({
  mediaId: OpaqueIdSchema,
  uploadMeta: MediaUploadMetaApiSchema,
  mediaStatus: MediaProcessStatusApiSchema,
});

export const UploadMediaApiRequestSchema = z.strictObject({
  filename: NonBlankStringSchema,
  extension: z.enum(['mp4', 'mov', 'webm', 'm4v']),
  md5: z.string().regex(/^[a-f\d]{32}$/i, '必须是 MD5 十六进制字符串'),
  expectedSize: z.number().int().positive(),
  mountTargetTagId: OpaqueIdSchema.optional(),
});

export const UploadMediaApiResponseSchema = z.object({
  mediaId: OpaqueIdSchema,
  putUrl: NonEmptyStringSchema.nullable(),
  callbackHeader: NonEmptyStringSchema.nullable(),
  objectKey: NonEmptyStringSchema,
  flashUploaded: z.boolean(),
});

export const MediaIdApiRequestSchema = z.strictObject({
  mediaId: OpaqueIdSchema,
});

export const ResourceMediaApiRequestSchema = z.strictObject({
  resourceId: OpaqueIdSchema,
});

export const ListPendingMediaApiResponseSchema = z.array(MediaResponseApiSchema);
export const SyncMediaStatusApiResponseSchema = MediaProcessStatusApiSchema;

export const GetMediaInfoApiResponseSchema = z.object({
  resourceInfo: ResourceItemApiSchema,
  mediaInfo: MediaResponseApiSchema,
});

export const GetMediaPlaybackApiResponseSchema = z.object({
  resourceId: OpaqueIdSchema,
  mediaId: OpaqueIdSchema,
  resourceType: ResourceTypeApiSchema,
  coverUrl: NullableStringSchema,
  manifestUrl: NullableStringSchema,
  playbackUrl: NullableStringSchema,
  durationMs: JavaLongStringSchema.nullable(),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
});

export type MediaStatusApiValue = z.infer<typeof MediaStatusApiSchema>;
export type MediaProcessStatusApi = z.infer<typeof MediaProcessStatusApiSchema>;
export type MediaResponseApi = z.infer<typeof MediaResponseApiSchema>;
export type UploadMediaApiRequest = z.infer<typeof UploadMediaApiRequestSchema>;
export type GetMediaInfoApiResponse = z.infer<typeof GetMediaInfoApiResponseSchema>;
export type GetMediaPlaybackApiResponse = z.infer<typeof GetMediaPlaybackApiResponseSchema>;
