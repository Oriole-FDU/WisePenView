import type { AuditTarget, MarketResource, SaleInfo } from '@/domains/Admin';
export interface AuditDialogProps {
  row: MarketResource;
  sale: SaleInfo;
  target: AuditTarget;
  onClose: () => void;
  onDone: () => void;
  onReload: () => void;
}
