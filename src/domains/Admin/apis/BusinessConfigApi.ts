import { executeApiContract } from '@/apis/executeApiContract';

import {
  ApplyBusinessConfigApiContract,
  type ApplyBusinessConfigRequest,
  GetServiceConfigsApiContract,
  ListBusinessConfigsApiContract,
} from './BusinessConfigApi.contract';

export const BusinessConfigApi = {
  listConfigs: () => executeApiContract(ListBusinessConfigsApiContract, undefined),
  listServiceConfigs: (service: string) =>
    executeApiContract(GetServiceConfigsApiContract, { service }),
  applyConfig: (request: ApplyBusinessConfigRequest) =>
    executeApiContract(ApplyBusinessConfigApiContract, request),
};
