import type { MarketSearchApiResponse } from '../apis/AdminMarketApi.schema';
import type { MarketResource } from '../entity/market';

// 只移除搜索服务插入的高亮标记，解码后交给 React 文本节点。
function plainText(value: string) {
  return value
    .replaceAll('<em class="wp-highlight">', '')
    .replaceAll('</em>', '')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&amp;', '&');
}
export function mapMarketPage({ list, total, totalPage }: MarketSearchApiResponse) {
  return {
    total,
    totalPage,
    list: list.map(
      ({ marketSaleInfo, resourceName, highlightContent, ...hit }): MarketResource => ({
        ...hit,
        key: JSON.stringify([hit.resourceId, hit.marketGroupId, marketSaleInfo.offerVersion]),
        status: marketSaleInfo.status,
        offerVersion: marketSaleInfo.offerVersion,
        resourceName: plainText(resourceName),
        excerpt: plainText(highlightContent ?? ''),
      })
    ),
  };
}
