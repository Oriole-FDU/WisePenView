import { z } from 'zod';

import {
  createPageResponseSchema,
  EpochMillisSchema,
  NonBlankStringSchema,
  OpaqueIdSchema,
  PageApiRequestSchema,
} from '@/apis/schema';
import { ResourceActionListSchema } from '@/domains/_shared/access';
import { ResourceSearchScopeApiSchema, ResourceTypeApiSchema } from '@/domains/Resource';

import { auditTargets, saleStates } from '../entity/market';

const status = z.enum(saleStates);
const offerVersion = z.number().int().positive();
export const SaleKeyApiSchema = z.strictObject({
  resourceId: OpaqueIdSchema,
  marketGroupId: OpaqueIdSchema,
});
export const MarketSearchApiRequestSchema = PageApiRequestSchema.extend({
  keyword: NonBlankStringSchema.optional(),
  marketGroupId: OpaqueIdSchema.optional(),
  scope: ResourceSearchScopeApiSchema,
  status: status.optional(),
});
export const MarketSearchApiResponseSchema = createPageResponseSchema(
  z.object({
    ...SaleKeyApiSchema.shape,
    resourceType: ResourceTypeApiSchema,
    resourceName: NonBlankStringSchema,
    ownerId: OpaqueIdSchema,
    marketSaleInfo: z.object({ status, offerVersion }),
    highlightContent: z.string().nullable(),
    updateTime: EpochMillisSchema,
  })
);
export const SaleInfoApiSchema = z.object({
  status,
  offerVersion,
  reviewActions: ResourceActionListSchema.nullable(),
  reviewContentPercentage: z.number().int().min(0).max(100),
  marketSaleTiers: z
    .array(
      z.object({
        offerId: OpaqueIdSchema,
        price: z.number().int().nonnegative(),
        grantedActions: ResourceActionListSchema,
      })
    )
    .min(1),
  auditAt: EpochMillisSchema.nullable(),
  auditMessage: z.string().nullable(),
});
export const SaleAuditApiRequestSchema = SaleKeyApiSchema.extend({
  offerVersion,
  status: z.enum(auditTargets),
  expectedStatus: status,
  expectedOfferIds: z.array(OpaqueIdSchema).min(1),
  auditMessage: NonBlankStringSchema.optional(),
}).refine((data) => !['REJECTED', 'BANNED'].includes(data.status) || !!data.auditMessage?.trim(), {
  path: ['auditMessage'],
});
export type MarketSearchApiResponse = z.infer<typeof MarketSearchApiResponseSchema>;
