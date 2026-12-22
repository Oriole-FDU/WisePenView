import type { ApiContractRequest } from '@/apis/contract';
import { executeApiContract } from '@/apis/executeApiContract';

import {
  MarketSearchApiContract,
  SaleAuditApiContract,
  SaleInfoApiContract,
} from './AdminMarketApi.contract';

export const AdminMarketApi = {
  search(req: ApiContractRequest<typeof MarketSearchApiContract>) {
    return executeApiContract(MarketSearchApiContract, req);
  },
  getSaleInfo(req: ApiContractRequest<typeof SaleInfoApiContract>) {
    return executeApiContract(SaleInfoApiContract, req);
  },
  async auditSale(req: ApiContractRequest<typeof SaleAuditApiContract>): Promise<void> {
    await executeApiContract(SaleAuditApiContract, req);
  },
};
