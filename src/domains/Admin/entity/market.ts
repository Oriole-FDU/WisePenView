import type { ResourceAction } from '@/domains/_shared/access';
import type { SearchScope } from '@/domains/Resource';

export const saleStates = [
  'PENDING_REVIEW',
  'PUBLISHED',
  'REJECTED',
  'OFF_SHELF',
  'BANNED',
] as const;
export const auditTargets = ['PUBLISHED', 'REJECTED', 'OFF_SHELF', 'BANNED'] as const;
export type SaleState = (typeof saleStates)[number];
export type AuditTarget = (typeof auditTargets)[number];
export const MARKET_CONFLICT = 5736;
export const MARKET_MISSING = 5711;

export interface MarketQuery {
  keyword?: string;
  marketGroupId?: string;
  scope: SearchScope;
  status?: SaleState;
  page: number;
  size: number;
}
export interface SaleKey {
  resourceId: string;
  marketGroupId: string;
}
export interface MarketResource extends SaleKey {
  key: string;
  resourceType: string;
  resourceName: string;
  ownerId: string;
  excerpt: string;
  updateTime: number;
  status: SaleState;
  offerVersion: number;
}
export interface SaleInfo {
  status: SaleState;
  offerVersion: number;
  reviewActions: ResourceAction[] | null;
  reviewContentPercentage: number;
  marketSaleTiers: { offerId: string; price: number; grantedActions: ResourceAction[] }[];
  auditMessage: string | null;
  auditAt: number | null;
}
export interface SaleAudit extends SaleKey {
  offerVersion: number;
  expectedStatus: SaleState;
  expectedOfferIds: string[];
  status: AuditTarget;
  auditMessage?: string;
}
