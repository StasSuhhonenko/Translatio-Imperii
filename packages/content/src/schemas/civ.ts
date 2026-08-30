import { z } from 'zod';
import { YieldDeltaSchema } from './yields';

/**
 * A civ's **active** traits — full-strength bonuses while the civ is held (design §7). Yields read
 * these at computation time, never cached into state, so a civ switch re-prices everything for free
 * (PLAN M3/M5). Skeleton scope is a flat per-city yield bonus; that is deliberately the whole of it.
 *
 * NOT here (design §7, PLAN §5): `legacyTrait` (predecessor echoes) and belief `affinity` — both belong
 * to the undesigned recommendation/identity system and must not be stubbed in. When they arrive they
 * are additive schema fields behind a save migration, not a reshape of this one.
 */
export const TraitSetSchema = z.object({
  /** Flat yields added to every city this civ owns, each turn. */
  cityYieldBonus: YieldDeltaSchema.default({}),
});

export type TraitSet = z.infer<typeof TraitSetSchema>;

/**
 * A civilization (design §2–§4). `sphereId` is the hard succession constraint; `predecessors` are the
 * civs one era earlier this civ may succeed (empty ⇒ an era-0 sphere root). `eraIndex` is the era it is
 * playable in. `cityNames` is its non-empty, unique name pool (consumed by a per-player index, never
 * mutated — design §8). `flavor.switchPrompt` is the succession-modal line ("Become Kievan Rus?").
 *
 * The reserved recommendation seams live on `SuccessionCandidate` and the resolver (PLAN §5), NOT on
 * this def: no `legacyTrait`, no `affinity` here.
 */
export const CivSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  adjective: z.string().min(1),
  sphereId: z.string().min(1),
  eraIndex: z.number().int().min(0),
  predecessors: z.array(z.string().min(1)).default([]),
  traits: TraitSetSchema.default({ cityYieldBonus: {} }),
  cityNames: z.array(z.string().min(1)).min(1),
  flavor: z.object({
    switchPrompt: z.string().min(1),
    description: z.string().min(1),
  }),
});

export type CivDef = z.infer<typeof CivSchema>;

/**
 * A cultural sphere — one file per sphere (slavic.ts, …), aggregated in `spheres/index.ts`. Holds the
 * civs whose succession DAG stays within it (design §2 rule 2). The full era tables plus a second
 * sphere are authored in M6; M3 ships a minimal Slavic set so traits, city names, and the sandbox are
 * exercisable.
 */
export const SphereSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  civs: z.array(CivSchema).min(1),
});

export type SphereDef = z.infer<typeof SphereSchema>;
