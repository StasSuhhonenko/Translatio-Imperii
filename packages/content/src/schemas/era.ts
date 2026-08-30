import { z } from 'zod';

/**
 * An era (M4) — the game's chapter unit and the *only* point at which a civ switch happens
 * (design §2 rule 1). `GameState.currentEraIndex` is a position in the authored `eras` array, and a
 * `CivDef.eraIndex` names the same position; array order therefore IS era order, which is why there is
 * no `index` field to keep in sync.
 *
 * `lengthInTurns` implements the skeleton era-end trigger (design §9): an era lasts a fixed number of
 * rounds. It lives here, in content, precisely so the trigger is data — and it is consumed only through
 * the engine's `EraEndRule`, so the planned v2 rule (research-threshold, or a hybrid using this as a
 * ceiling) replaces the rule class without touching the transition flow or this schema.
 */
export const EraSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  /** Rounds this era lasts under the fixed-turn rule. Ignored for the final era, which never ends. */
  lengthInTurns: z.number().int().min(1),
});

export type EraDef = z.infer<typeof EraSchema>;
