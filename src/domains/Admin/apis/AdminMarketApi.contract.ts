import { defineApiContract } from '@/apis/contract';
import { EmptyApiResponseSchema } from '@/apis/schema';

import {
  MarketSearchApiRequestSchema,
  MarketSearchApiResponseSchema,
  SaleAuditApiRequestSchema,
  SaleInfoApiSchema,
  SaleKeyApiSchema,
} from './AdminMarketApi.schema';

export const MarketSearchApiContract = defineApiContract({
  name: 'MarketSearchApi',
  method: 'GET',
  endpoint: '/admin/market/searchMarketResources',
  requestPlacement: 'query',
  transport: 'json',
  request: MarketSearchApiRequestSchema,
  response: MarketSearchApiResponseSchema,
});
export const SaleInfoApiContract = defineApiContract({
  name: 'SaleInfoApi',
  method: 'GET',
  endpoint: '/admin/market/getSaleInfo',
  requestPlacement: 'query',
  transport: 'json',
  request: SaleKeyApiSchema,
  response: SaleInfoApiSchema,
});
export const SaleAuditApiContract = defineApiContract({
  name: 'SaleAuditApi',
  method: 'POST',
  endpoint: '/admin/market/auditSale',
  requestPlacement: 'body',
  transport: 'json',
  request: SaleAuditApiRequestSchema,
  response: EmptyApiResponseSchema,
});
