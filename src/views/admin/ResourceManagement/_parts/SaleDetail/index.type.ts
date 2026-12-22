import type { MarketResource } from '@/domains/Admin';
export interface SaleDetailProps {
  row: MarketResource;
  onClose: () => void;
}
