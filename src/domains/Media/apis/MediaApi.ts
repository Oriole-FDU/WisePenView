import { executeApiContract } from '@/apis/executeApiContract';

import {
  CancelMediaProcessApiContract,
  type CancelMediaProcessApiContractRequest,
  type CancelMediaProcessApiContractResponse,
  GetMediaInfoApiContract,
  type GetMediaInfoApiContractRequest,
  type GetMediaInfoApiContractResponse,
  GetMediaPlaybackApiContract,
  type GetMediaPlaybackApiContractRequest,
  type GetMediaPlaybackApiContractResponse,
  ListPendingMediaApiContract,
  type ListPendingMediaApiContractResponse,
  RetryMediaProcessApiContract,
  type RetryMediaProcessApiContractRequest,
  type RetryMediaProcessApiContractResponse,
  SyncMediaStatusApiContract,
  type SyncMediaStatusApiContractRequest,
  type SyncMediaStatusApiContractResponse,
  UploadMediaApiContract,
  type UploadMediaApiContractRequest,
  type UploadMediaApiContractResponse,
} from './MediaApi.contract';

function uploadMedia(
  request: UploadMediaApiContractRequest
): Promise<UploadMediaApiContractResponse> {
  return executeApiContract(UploadMediaApiContract, request, { timeout: 30_000 });
}

function listPendingMedia(): Promise<ListPendingMediaApiContractResponse> {
  return executeApiContract(ListPendingMediaApiContract, undefined);
}

function syncMediaStatus(
  request: SyncMediaStatusApiContractRequest
): Promise<SyncMediaStatusApiContractResponse> {
  return executeApiContract(SyncMediaStatusApiContract, request);
}

function retryMediaProcess(
  request: RetryMediaProcessApiContractRequest
): Promise<RetryMediaProcessApiContractResponse> {
  return executeApiContract(RetryMediaProcessApiContract, request);
}

function cancelMediaProcess(
  request: CancelMediaProcessApiContractRequest
): Promise<CancelMediaProcessApiContractResponse> {
  return executeApiContract(CancelMediaProcessApiContract, request);
}

function getMediaInfo(
  request: GetMediaInfoApiContractRequest
): Promise<GetMediaInfoApiContractResponse> {
  return executeApiContract(GetMediaInfoApiContract, request);
}

function getPlayback(
  request: GetMediaPlaybackApiContractRequest
): Promise<GetMediaPlaybackApiContractResponse> {
  return executeApiContract(GetMediaPlaybackApiContract, request);
}

export const MediaApi = {
  uploadMedia,
  listPendingMedia,
  syncMediaStatus,
  retryMediaProcess,
  cancelMediaProcess,
  getMediaInfo,
  getPlayback,
};
