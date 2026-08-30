import { z } from 'zod';

/**
 * The three skeleton yields, each with exactly one consumer so none is dead weight (M3):
 *   food       → city population growth
 *   production → the city production queue
 *   science    → tech research
 * Gold/culture/faith join later with the systems that spend them (belief axis, economy).
 */
export const YieldSchema = z.object({
  food: z.number().default(0),
  production: z.number().default(0),
  science: z.number().default(0),
});

export type YieldSet = z.infer<typeof YieldSchema>;

/** A partial yield delta — the shape traits and other modifiers add on top of base tile yields. */
export const YieldDeltaSchema = YieldSchema.partial();

export type YieldDelta = z.infer<typeof YieldDeltaSchema>;
