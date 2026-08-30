import { z } from 'zod';

/**
 * A technology (M3): a node in a small generic research tree. `prerequisites` reference other tech ids
 * — a research is available only once all its prerequisites are completed. Graph integrity (every
 * prerequisite exists, no cycles) is enforced by scripts/validate-content.ts, wired into CI in M6.
 */
export const TechSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  /** Science points required to complete this tech. */
  cost: z.number().int().min(1),
  prerequisites: z.array(z.string().min(1)).default([]),
});

export type TechDef = z.infer<typeof TechSchema>;
