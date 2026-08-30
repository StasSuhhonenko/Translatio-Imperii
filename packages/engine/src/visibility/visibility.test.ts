import { describe, it, expect } from 'vitest';
import {
  computeVisibleTiles,
  accumulateExplored,
  hasSightOf,
} from './visibility';
import { hexSetHas } from '../core/hexset';
import { mkState, mkPlayer, mkUnit, flatMap, indexById } from '../testing/fixtures';
import { offsetToAxial } from '../map/hex';

const map = flatMap(16, 16, 'grassland');
const scoutPos = offsetToAxial({ col: 8, row: 8 });
const foreignPos = offsetToAxial({ col: 9, row: 8 }); // adjacent to the scout

/** A two-player state: p1 scout at center, p2 warrior next to it. */
function twoPlayerState() {
  return mkState({
    map,
    players: [mkPlayer('p1', 'samo'), mkPlayer('p2', 'rus')],
    units: indexById([
      mkUnit('u1', 'p1', 'scout', scoutPos, 3),
      mkUnit('u2', 'p2', 'warrior', foreignPos, 2),
    ]),
  });
}

describe('computeVisibleTiles', () => {
  it('covers exactly the unit sight radius (scout sees farther than a warrior)', () => {
    const state = twoPlayerState();
    // hexesInRange count = 3r(r+1)+1: scout r=3 ⇒ 37, warrior r=2 ⇒ 19.
    expect(Object.keys(computeVisibleTiles(state, 'p1')).length).toBe(37);
    expect(Object.keys(computeVisibleTiles(state, 'p2')).length).toBe(19);
  });

  it('is derived, not stored — recomputing gives the same set', () => {
    const state = twoPlayerState();
    expect(computeVisibleTiles(state, 'p1')).toEqual(computeVisibleTiles(state, 'p1'));
  });

  it('is per-player: each sees only its own units’ surroundings', () => {
    const state = twoPlayerState();
    const p2Far = offsetToAxial({ col: 0, row: 0 });
    expect(hasSightOf(state, 'p2', p2Far)).toBe(false);
  });
});

describe('accumulateExplored', () => {
  it('folds current visibility into the explored set', () => {
    const state = twoPlayerState();
    const explored = accumulateExplored(state, 'p1');
    expect(hexSetHas(explored, scoutPos)).toBe(true);
    // A far corner the scout has never seen stays unexplored.
    expect(hexSetHas(explored, offsetToAxial({ col: 15, row: 15 }))).toBe(false);
  });

  it('grows as a unit moves into new tiles, and never forgets old ones', () => {
    const state = twoPlayerState();
    const seeded = {
      ...state,
      players: [{ ...state.players[0]!, exploredTiles: accumulateExplored(state, 'p1') }, state.players[1]!],
    };
    const before = seeded.players[0]!.exploredTiles;

    // Move the scout east by 4 tiles.
    const newPos = offsetToAxial({ col: 12, row: 8 });
    const moved = { ...seeded, units: { ...seeded.units, u1: { ...seeded.units.u1!, position: newPos } } };
    const after = accumulateExplored(moved, 'p1');

    expect(hexSetHas(after, newPos)).toBe(true);
    // Everything explored before is still explored (superset).
    expect(Object.keys(before).every((key) => after[key] === true)).toBe(true);
    expect(Object.keys(after).length).toBeGreaterThan(Object.keys(before).length);
  });
});

describe('foreign units and fog (rendering rule, engine-decided)', () => {
  it('a foreign unit is in sight until it leaves the range, but its terrain stays explored', () => {
    const state = twoPlayerState();
    // p1 can currently see the tile the foreign warrior stands on.
    expect(hasSightOf(state, 'p1', foreignPos)).toBe(true);

    // p1 has explored that tile.
    const explored = accumulateExplored(state, 'p1');
    expect(hexSetHas(explored, foreignPos)).toBe(true);

    // The foreign unit walks out of the scout's sight.
    const awayPos = offsetToAxial({ col: 15, row: 15 });
    const moved = { ...state, units: { ...state.units, u2: { ...state.units.u2!, position: awayPos } } };

    // Its new position is no longer visible to p1 — the UI would stop drawing the unit …
    expect(hasSightOf(moved, 'p1', awayPos)).toBe(false);
    // … yet the terrain p1 already explored is retained.
    expect(hexSetHas(explored, foreignPos)).toBe(true);
  });
});
