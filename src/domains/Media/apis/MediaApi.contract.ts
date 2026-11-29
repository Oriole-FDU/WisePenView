import {
  type ApiContractRequest,
  type ApiContractResponse,
  defineApiContract,
} from '@/apis/contract';
import { EmptyApiRequestSchema, EmptyApiResponseSchema } from '@/apis/schema';

import {
  GetMediaInfoApiResponseSchema,
  GetMediaPlaybackApiResponseSchema,
  ListPendingMediaApiResponseSchema,
  MediaIdApiRequestSchema,
  ResourceMediaApiRequestSchema,
  SyncMediaStatusApiResponseSchema,
  UploadMediaApiRequestSchema,
  UploadMediaApiResponseSchema,
} from './MediaApi.schema';

export const UploadMediaApiContract = defineApiContract({
  name: 'UploadMediaApi',
  method: 'POST',
  endpoint: '/media/uploadMedia',
  requestPlacement: 'body',
  transport: 'json',
  request: UploadMediaApiRequestSchema,
  response: UploadMediaApiResponseSchema,
});

export const ListPendingMediaApiContract = defineApiContract({
  name: 'ListPendingMediaApi',
  method: 'GET',
  endpoint: '/media/listPendingMedia',
  requestPlacement: 'none',
  transport: 'json',
  request: EmptyApiRequestSchema,
  response: ListPendingMediaApiResponseSchema,
});

export const SyncMediaStatusApiContract = defineApiContract({
  name: 'SyncMediaStatusApi',
  method: 'POST',
  endpoint: '/media/syncMediaStatus',
  requestPlacement: 'query',
  transport: 'json',
  request: MediaIdApiRequestSchema,
  response: SyncMediaStatusApiResponseSchema,
});

export const RetryMediaProcessApiContract = defineApiContract({
  name: 'RetryMediaProcessApi',
  method: 'POST',
  endpoint: '/media/retryMediaProcess',
  requestPlacement: 'query',
  transport: 'json',
  request: MediaIdApiRequestSchema,
  response: EmptyApiResponseSchema,
});

export const CancelMediaProcessApiContract = defineApiContract({
  name: 'CancelMediaProcessApi',
  method: 'POST',
  endpoint: '/media/cancelMediaProcess',
  requestPlacement: 'query',
  transport: 'json',
  request: MediaIdApiRequestSchema,
  response: EmptyApiResponseSchema,
});

export const GetMediaInfoApiContract = defineApiContract({
  name: 'GetMediaInfoApi',
  method: 'GET',
  endpoint: '/media/getMediaInfo',
  requestPlacement: 'query',
  transport: 'json',
  request: ResourceMediaApiRequestSchema,
  response: GetMediaInfoApiResponseSchema,
});

export const GetMediaPlaybackApiContract = defineApiContract({
  name: 'GetMediaPlaybackApi',
  method: 'GET',
  endpoint: '/media/getPlayback',
  requestPlacement: 'query',
  transport: 'json',
  request: ResourceMediaApiRequestSchema,
  response: GetMediaPlaybackApiResponseSchema,
});

export type UploadMediaApiContractRequest = ApiContractRequest<typeof UploadMediaApiContract>;
export type UploadMediaApiContractResponse = ApiContractResponse<typeof UploadMediaApiContract>;
export type ListPendingMediaApiContractResponse = ApiContractResponse<
  typeof ListPendingMediaApiContract
>;
export type SyncMediaStatusApiContractRequest = ApiContractRequest<
  typeof SyncMediaStatusApiContract
>;
export type SyncMediaStatusApiContractResponse = ApiContractResponse<
  typeof SyncMediaStatusApiContract
>;
export type RetryMediaProcessApiContractRequest = ApiContractRequest<
  typeof RetryMediaProcessApiContract
>;
export type RetryMediaProcessApiContractResponse = ApiContractResponse<
  typeof RetryMediaProcessApiContract
>;
export type CancelMediaProcessApiContractRequest = ApiContractRequest<
  typeof CancelMediaProcessApiContract
>;
export type CancelMediaProcessApiContractResponse = ApiContractResponse<
  typeof CancelMediaProcessApiContract
>;
export type GetMediaInfoApiContractRequest = ApiContractRequest<typeof GetMediaInfoApiContract>;
export type GetMediaInfoApiContractResponse = ApiContractResponse<typeof GetMediaInfoApiContract>;
export type GetMediaPlaybackApiContractRequest = ApiContractRequest<
  typeof GetMediaPlaybackApiContract
>;
export type GetMediaPlaybackApiContractResponse = ApiContractResponse<
  typeof GetMediaPlaybackApiContract
>;
