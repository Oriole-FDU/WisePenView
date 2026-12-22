import { mockPage, mockResponse } from '@/domains/_shared/mock/response';
import { createError } from '@/utils/error';

import type { AdminMarketApi as Contract } from '../apis/AdminMarketApi';
import type { MarketSearchApiResponse } from '../apis/AdminMarketApi.schema';
import {
  MARKET_CONFLICT,
  MARKET_MISSING,
  type SaleInfo,
  type SaleKey,
  saleStates,
} from '../entity/market';

const samples = [
  ['NOTE', '数据结构 · 树与图的遍历'],
  ['PDF', '概率论与数理统计讲义'],
  ['DRAWIO', '课程知识图谱'],
  ['PPTX', '科研写作与文献检索'],
  ['DOCX', '实验报告模板'],
] as const;
const rows = Array.from({ length: 42 }, (_, i) => {
  const [resourceType, title] = samples[Math.floor(i / 2) % samples.length];
  const status = saleStates[i % saleStates.length];
  const resourceId = String(70001 + Math.floor(i / 2));
  const marketGroupId = String(3001 + (i % 2));
  const updateTime = Date.now() - i * 3600000;
  const sale: SaleInfo = {
    status,
    offerVersion: 1 + (i % 4),
    reviewContentPercentage: 20,
    reviewActions: ['DISCOVER', 'MARKET_VIEW'],
    marketSaleTiers: [
      { offerId: 'read-' + i, price: 5, grantedActions: ['DISCOVER', 'VIEW'] },
      { offerId: 'copy-' + i, price: 12, grantedActions: ['VIEW', 'FORK'] },
    ],
    auditAt: status === 'PENDING_REVIEW' ? null : updateTime,
    auditMessage: null,
  };
  const item: MarketSearchApiResponse['list'][number] = {
    resourceId,
    marketGroupId,
    ownerId: String(5100 + (Math.floor(i / 2) % 7)),
    updateTime,
    resourceName: title + ' · ' + (Math.floor(i / 2) + 1),
    resourceType,
    marketSaleInfo: sale,
    highlightContent: null,
  };
  return { item, sale };
});
function find({ resourceId, marketGroupId }: SaleKey) {
  const row = rows.find(
    ({ item }) => item.resourceId === resourceId && item.marketGroupId === marketGroupId
  );
  if (!row) throw createError({ source: 'api', code: MARKET_MISSING });
  return row;
}
export const AdminMarketApi: typeof Contract = {
  search(query) {
    const filtered = rows
      .filter(({ item, sale }) => {
        const note = item.resourceType === 'NOTE' || item.resourceType === 'DRAWIO';
        return (
          (!query.keyword || item.resourceName.includes(query.keyword)) &&
          (!query.marketGroupId || item.marketGroupId === query.marketGroupId) &&
          (!query.status || query.status === sale.status) &&
          (query.scope === 'ALL' || (query.scope === 'NOTE') === note)
        );
      })
      .map(({ item }) => item);
    return mockResponse(mockPage(filtered, query));
  },
  async getSaleInfo(key) {
    return mockResponse(find(key).sale);
  },
  async auditSale(request) {
    const { item, sale } = find(request);
    if (
      sale.offerVersion !== request.offerVersion ||
      sale.status !== request.expectedStatus ||
      sale.marketSaleTiers.length !== request.expectedOfferIds.length ||
      sale.marketSaleTiers.some((tier, i) => tier.offerId !== request.expectedOfferIds[i])
    )
      throw createError({ source: 'api', code: MARKET_CONFLICT });
    sale.status = request.status;
    sale.auditMessage = request.auditMessage ?? null;
    sale.auditAt = Date.now();
    item.updateTime = sale.auditAt;
    await mockResponse(undefined);
  },
};
