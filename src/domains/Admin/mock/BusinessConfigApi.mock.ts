import { mockResponse } from '@/domains/_shared/mock/response';
import { createError } from '@/utils/error';

import type { BusinessConfigApi as RealApi } from '../apis/BusinessConfigApi';
import { type BusinessConfig, CONFIG_REVISION_CONFLICT } from '../entity/businessConfig';

const service = 'wisepen-system-service';
let revision = 1;
const configs: BusinessConfig[] = [
  {
    code: 'batch-task-execution',
    name: '批量任务执行配置',
    description: '每批处理的任务项数量',
    restartRequired: false,
    exists: true,
    value: { 'batch-size': 20 },
    schema: {
      type: 'object',
      additionalProperties: false,
      properties: { 'batch-size': { type: 'integer', minimum: 1 } },
    },
  },
  {
    code: 'batch-task-schedule',
    name: '批量任务轮询调度',
    description: '轮询间隔',
    restartRequired: true,
    exists: false,
    value: null,
    schema: {
      type: 'object',
      additionalProperties: false,
      properties: { 'poll-delay-ms': { type: 'integer', minimum: 1 } },
    },
  },
];

export const BusinessConfigApi: typeof RealApi = {
  listConfigs: () =>
    mockResponse(
      configs.map(({ code, name, description, restartRequired }) => ({
        code,
        name,
        description,
        restartRequired,
        service,
      }))
    ),
  listServiceConfigs: (selected) => {
    if (selected !== service) throw createError({ code: 2311, source: 'api' });
    return mockResponse({ service, revision: String(revision), configs });
  },
  applyConfig: async (change) => {
    const item = configs.find((config) => config.code === change.code);
    if (!item) throw createError({ code: 2311, source: 'api' });
    if (change.revision !== String(revision))
      throw createError({ code: CONFIG_REVISION_CONFLICT, source: 'api' });
    item.exists = true;
    item.value = structuredClone(change.value);
    revision += 1;
    return mockResponse({ published: true, revision: String(revision) });
  },
};
