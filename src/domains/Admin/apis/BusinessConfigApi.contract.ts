import { type ApiContractRequest, defineApiContract } from '@/apis/contract';
import { EmptyApiRequestSchema } from '@/apis/schema';

import {
  ApplyConfigSchema,
  ConfigDirectorySchema,
  PublishResultSchema,
  ServiceConfigsSchema,
  ServiceQuerySchema,
} from './BusinessConfigApi.schema';

export const ListBusinessConfigsApiContract = defineApiContract({
  name: 'ListBusinessConfigsApi',
  method: 'GET',
  endpoint: '/system/admin/businessConfig/listConfigs',
  requestPlacement: 'none',
  transport: 'json',
  request: EmptyApiRequestSchema,
  response: ConfigDirectorySchema,
});

export const GetServiceConfigsApiContract = defineApiContract({
  name: 'GetServiceConfigsApi',
  method: 'GET',
  endpoint: '/system/admin/businessConfig/listServiceConfigs',
  requestPlacement: 'query',
  transport: 'json',
  request: ServiceQuerySchema,
  response: ServiceConfigsSchema,
});

export const ApplyBusinessConfigApiContract = defineApiContract({
  name: 'ApplyBusinessConfigApi',
  method: 'POST',
  endpoint: '/system/admin/businessConfig/applyConfig',
  requestPlacement: 'body',
  transport: 'json',
  request: ApplyConfigSchema,
  response: PublishResultSchema,
});

export type ApplyBusinessConfigRequest = ApiContractRequest<typeof ApplyBusinessConfigApiContract>;
