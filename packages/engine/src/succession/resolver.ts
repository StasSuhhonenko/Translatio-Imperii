import { contentIndex } from '@historicism/content';
import type { CivDef } from '@historicism/content';
import type { GameState, SuccessionCandidate } from '../core/state';
import type { PlayerId } from '../core/ids';

/**
 * Candidate resolution — the flagship mechanic's read side (PLAN §5, design §4).
 *
 * SCOPE GUARD: this ranks nothing. Candidates come back in **sphere-file data order**, unranked and
 * unscored, and every graph-eligible successor is always choosable — belief and behaviour weight
 * recommendations, they never gate eligibility (design §5.1, resolved). Assembly is kept behind this
 * class so a future `ScoringStrategy` can sort/annotate its output without any caller changing.
 */
export class SuccessionResolver {
  /**
   * The successors `playerId` may adopt, given the era the game has just entered: every civ in the
   * player's own sphere that is playable in this era and names the player's current civ among its
   * `predecessors`, followed by any `injectedCandidates` standing for that player.
   *
   * Returns empty when the player has no successor at this era — the final era, or a graph dead end.
   * Dead ends are a content bug that M6's validator rejects at build time; the engine treats one as
   * "no choice to make" rather than throwing, so a malformed sphere cannot brick a game.
   */
  getCandidates(state: GameState, playerId: PlayerId): SuccessionCandidate[] {
    const player = state.players.find((p) => p.id === playerId);
    if (player === undefined) {
      return [];
    }
    const current = contentIndex.civById.get(player.civId);
    if (current === undefined) {
      return [];
    }

    const sphere = contentIndex.civsBySphere.get(current.sphereId) ?? [];
    const successors = sphere.filter(
      (civ: CivDef) =>
        civ.eraIndex === state.currentEraIndex && civ.predecessors.includes(player.civId),
    );

    // The reserved cross-sphere seam (design §10): deliberately NOT sphere-filtered, always empty today.
    const injected = (state.injectedCandidates[playerId] ?? []).filter(
      (civId) => contentIndex.civById.has(civId) && !successors.some((civ) => civ.id === civId),
    );

    return [...successors.map((civ) => civ.id), ...injected].map((civId) => ({ civId }));
  }
}

/** The resolver the engine uses. A module constant, never state — behaviour is not serialized. */
export const defaultSuccessionResolver = new SuccessionResolver();
