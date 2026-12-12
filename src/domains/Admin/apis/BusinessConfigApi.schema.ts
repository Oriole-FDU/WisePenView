import { z } from 'zod';

import { NonBlankStringSchema } from '@/apis/schema';

const Summary = z.object({
  code: NonBlankStringSchema,
  name: z.string(),
  description: z.string(),
  restartRequired: z.boolean(),
});

export const ConfigDirectorySchema = z.array(Summary.extend({ service: NonBlankStringSchema }));
export const ServiceQuerySchema = z.strictObject({ service: NonBlankStringSchema });
export const ServiceConfigsSchema = z.object({
  service: NonBlankStringSchema,
  revision: NonBlankStringSchema,
  configs: z.array(
    Summary.extend({
      schema: z.record(z.string(), z.json()),
      exists: z.boolean(),
      value: z.json(),
    })
  ),
});
export const ApplyConfigSchema = z.strictObject({
  code: NonBlankStringSchema,
  revision: NonBlankStringSchema,
  value: z
    .json()
    .nonoptional()
    .refine((value) => value !== null),
});
export const PublishResultSchema = z.object({
  published: z.boolean(),
  revision: NonBlankStringSchema,
});
