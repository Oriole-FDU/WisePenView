import { AgentApi, putOssPresignedUrl } from '@domain-apis';

import { createError, FRONTEND_CLIENT_ERROR } from '@/utils/error';
import { computeFileMd5 } from '@/utils/file/computeFileMd5';

import { AgentServicesMap } from '../mapper/AgentServices.map';
import type { IAgentService } from './index.type';

export const createAgentServices = (): IAgentService => ({
  async createAgent(title, name, description, pathTagId) {
    const resourceId = await AgentApi.createAgent({
      title,
      name,
      description,
      mountTargetTagId: pathTagId,
    });
    if (!resourceId) {
      throw createError({
        code: FRONTEND_CLIENT_ERROR.AGENT_CREATE_RESOURCE_ID_MISSING,
        source: 'client',
      });
    }
    return resourceId;
  },
  async getAgentDetail(resourceId, version) {
    const info = await AgentApi.getAgentInfo({ resourceId });
    const bundle =
      version !== undefined && version > 0
        ? await AgentApi.getAgentVersionBundleInfo(resourceId, version)
        : undefined;
    return AgentServicesMap.mapAgentDetail({ resourceId, info, bundle });
  },
  async getResourceAccessInfo(resourceId) {
    const data = await AgentApi.getAgentInfo({ resourceId });
    return data.resourceInfo;
  },
  async saveAgentDraft(request) {
    const requests = AgentServicesMap.mapSaveAgentDraftRequests(request);
    const saves = [
      AgentApi.changeAgentInfo(requests.info),
      AgentApi.updateAgentSpec(requests.spec),
    ];
    try {
      await Promise.all(saves);
    } catch (error) {
      // 等同次保存的另一支请求结束，避免重试时旧请求覆盖新值。
      await Promise.allSettled(saves);
      throw error;
    }
  },
  async publishVersion(resourceId) {
    await AgentApi.publishAgentVersion({ resourceId });
  },
  async uploadAsset(resourceId, draftVersion, { file, path = '/' }) {
    const response = await AgentApi.initUploadAgentAssets({
      resourceId,
      draftVersion,
      assets: [
        {
          name: file.name,
          path,
          assetResourceType: AgentServicesMap.resolveAssetResourceType(file.name),
          md5: await computeFileMd5(file),
          expectedSize: file.size,
        },
      ],
    });
    const ticket = response.assetUploadTickets[0];
    if (!ticket?.assetId) {
      throw createError({
        code: FRONTEND_CLIENT_ERROR.AGENT_UPLOAD_ASSET_ID_MISSING,
        source: 'client',
      });
    }
    try {
      if (ticket.putUrl && ticket.callbackHeader) {
        await putOssPresignedUrl({
          putUrl: ticket.putUrl,
          callbackHeader: ticket.callbackHeader,
          body: file,
        });
      }
    } catch (error) {
      if (ticket.objectKey) {
        await AgentApi.cancelUploadAgentAssets({
          resourceId,
          draftVersion,
          uploads: [{ assetId: ticket.assetId, objectKey: ticket.objectKey }],
        }).catch(() => undefined);
      }
      throw error;
    }
  },
  async deleteAssets(resourceId, draftVersion, assetIds) {
    if (assetIds.length === 0) return;
    await AgentApi.deleteAgentAssets({ resourceId, draftVersion, assetIds });
  },
});
