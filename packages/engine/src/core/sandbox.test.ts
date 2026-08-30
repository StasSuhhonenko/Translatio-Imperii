import { describe, it, expect } from 'vitest';
import { applyCommand } from './reducer';
import { hashState } from '../log/hash';
import { mkState, mkPlayer, mkUnit, flatMap, indexById } from '../testing/fixtures';
import { offsetToAxial, neighbors } from '../map/hex';
import { hexKey } from './hexset';
import type { Command } from './commands';
import type { GameState, MapState } from './state';

/**
 * The M3 "playable sandbox" acceptance, end to end: move a settler, found a city, queue a unit, choose a
 * research, then end turns until both the unit and the tech complete — with fog of war accumulating and
 * the whole sequence replaying to an identical hash.
 *
 * Map: grassland with a ring of hills around the founding tile, so the city earns production (hills) for
 * the warrior while the Bohemian science trait funds the tech — one civ, both currencies flowing.
 */
function ringMap(): { map: MapState; center: { q: number; r: number }; west: { q: number; r: number } } {
  const base = flatMap(14, 10, 'grassland');
  const center = offsetToAxial({ col: 5, row: 5 });
  const ring = new Set(neighbors(center).map(hexKey));
  const tiles = base.tiles.map((t) => (ring.has(hexKey(t.position)) ? { ...t, terrainId: 'hills' } : t));
  const west = neighbors(center).find((n) => n.q === center.q - 1 && n.r === center.r)!;
  return { map: { ...base, tiles }, center, west };
}

function startState(): { state: GameState; center: { q: number; r: number } } {
  const { map, center, west } = ringMap();
  const state = mkState({
    map,
    players: [mkPlayer('p1', 'bohemia')], // +1 science/turn
    units: indexById([
      mkUnit('settler', 'p1', 'settler', west, 2),
      mkUnit('scout', 'p1', 'scout', center, 3),
    ]),
  });
  return { state, center };
}

describe('playable sandbox loop (M3 acceptance)', () => {
  it('move settler → found city → queue unit → research → end turns until both complete', () => {
    const { state: s0, center } = startState();

    // 1. Move the settler onto the grassland center.
    const moved = applyCommand(s0, { issuerId: 'p1', type: 'MOVE_UNIT', unitId: 'settler', path: [center] });
    expect(moved.state.units.settler!.position).toEqual(center);

    // 2. Found the city there (consumes the settler).
    const founded = applyCommand(moved.state, { issuerId: 'p1', type: 'FOUND_CITY', unitId: 'settler' });
    expect(founded.events[0]!.type).toBe('CityFounded');
    const cityId = Object.keys(founded.state.cities)[0]!;

    // 3 & 4. Queue a warrior and research pottery.
    const queued = applyCommand(founded.state, {
      issuerId: 'p1',
      type: 'SET_PRODUCTION',
      cityId,
      item: { kind: 'unit', unitTypeId: 'warrior' },
    });
    let state = applyCommand(queued.state, { issuerId: 'p1', type: 'SET_RESEARCH', techId: 'pottery' }).state;

    // 5. End turns until the unit is produced and the tech researched.
    let produced = false;
    let researched = false;
    let grew = false;
    for (let i = 0; i < 40 && !(produced && researched); i++) {
      const res = applyCommand(state, { issuerId: 'p1', type: 'END_TURN' });
      state = res.state;
      res.events.forEach((event) => {
        if (event.type === 'UnitProduced') produced = true;
        if (event.type === 'TechResearched' && event.techId === 'pottery') researched = true;
        if (event.type === 'CityGrew') grew = true;
      });
    }

    expect(produced).toBe(true);
    expect(researched).toBe(true);
    expect(grew).toBe(true);
    // A warrior now exists in addition to the surviving scout.
    expect(Object.values(state.units).some((u) => u.typeId === 'warrior')).toBe(true);
    // Fog of war accumulated well beyond the starting tiles.
    expect(Object.keys(state.players[0]!.exploredTiles).length).toBeGreaterThan(15);
  });

  it('is deterministic: the same command sequence twice yields an identical state hash', () => {
    const script: readonly Command[] = [
      { issuerId: 'p1', type: 'MOVE_UNIT', unitId: 'scout', path: [{ q: 6, r: 5 }] },
      { issuerId: 'p1', type: 'SET_RESEARCH', techId: 'mining' },
      { issuerId: 'p1', type: 'FOUND_CITY', unitId: 'settler' },
      { issuerId: 'p1', type: 'END_TURN' },
      { issuerId: 'p1', type: 'END_TURN' },
    ];
    const run = () => {
      const { state } = startState();
      return script.reduce((s, command) => applyCommand(s, command).state, state);
    };
    expect(hashState(run())).toBe(hashState(run()));
  });
});
