'use client';

import { content, contentIndex } from '@historicism/content';
import {
  tileAt,
  cityYields,
  foodToGrow,
  canFoundCityAt,
  type CityState,
  type UnitState,
} from '@historicism/engine';
import { useGameStore } from '../../store/gameStore';

/** The right-hand context panel: acts on the selected unit, or inspects the selected city / tile. */
export default function SelectionPanel() {
  const game = useGameStore((s) => s.game);
  const localPlayerId = useGameStore((s) => s.localPlayerId);
  const selectedHex = useGameStore((s) => s.selectedHex);
  const selectedUnitId = useGameStore((s) => s.selectedUnitId);

  const unit = selectedUnitId ? game.units[selectedUnitId] : undefined;
  const city = selectedHex
    ? Object.values(game.cities).find(
        (c) => c.position.q === selectedHex.q && c.position.r === selectedHex.r,
      )
    : undefined;

  if (unit && unit.ownerId === localPlayerId) {
    return <UnitPanel unit={unit} />;
  }
  if (city) {
    return <CityPanel city={city} owned={city.ownerId === localPlayerId} />;
  }
  return <TilePanel />;
}

function UnitPanel({ unit }: { unit: UnitState }) {
  const game = useGameStore((s) => s.game);
  const foundCity = useGameStore((s) => s.foundCity);
  const def = contentIndex.unitById.get(unit.typeId);
  const canFound = Boolean(def?.canFoundCity) && canFoundCityAt(game, unit.position);

  return (
    <aside className="panel">
      <h2>{def ? def.name : unit.typeId}</h2>
      <dl>
        <dt>Movement</dt>
        <dd>
          {unit.movementRemaining} / {def ? def.movement : '—'}
        </dd>
        <dt>Sight</dt>
        <dd>{def ? def.sightRange : '—'}</dd>
        <dt>Position</dt>
        <dd>
          q {unit.position.q}, r {unit.position.r}
        </dd>
      </dl>
      {def?.canFoundCity ? (
        <button className="panel-action" onClick={foundCity} disabled={!canFound}>
          Found City
        </button>
      ) : null}
      <p className="hint">Click a tile to move · click a unit to select</p>
    </aside>
  );
}

function CityPanel({ city, owned }: { city: CityState; owned: boolean }) {
  const game = useGameStore((s) => s.game);
  const setProduction = useGameStore((s) => s.setProduction);
  const yields = cityYields(game, city);
  const producing = city.production ? contentIndex.unitById.get(city.production.unitTypeId) : undefined;
  const cost = producing ? producing.cost : 0;

  return (
    <aside className="panel">
      <h2>{city.name}</h2>
      <dl>
        <dt>Population</dt>
        <dd>{city.population}</dd>
        <dt>Food</dt>
        <dd>
          {city.foodStored} / {foodToGrow(city.population)} (+{yields.food})
        </dd>
        <dt>Production</dt>
        <dd>+{yields.production}</dd>
        <dt>Science</dt>
        <dd>+{yields.science}</dd>
      </dl>

      {owned ? (
        <div className="panel-block">
          <div className="panel-block-title">Building</div>
          <div className="build-status">
            {producing ? `${producing.name} — ${city.productionStored}/${cost}` : 'Nothing queued'}
          </div>
          <div className="build-options">
            {content.units.map((u) => (
              <button
                key={u.id}
                className={
                  city.production?.unitTypeId === u.id ? 'chip chip-active' : 'chip'
                }
                onClick={() => setProduction(city.id, { kind: 'unit', unitTypeId: u.id })}
              >
                {u.name} ({u.cost})
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p className="hint">A rival city.</p>
      )}
    </aside>
  );
}

function TilePanel() {
  const game = useGameStore((s) => s.game);
  const selectedHex = useGameStore((s) => s.selectedHex);
  const tile = selectedHex ? tileAt(game.map, selectedHex) : undefined;
  const terrain = tile ? content.terrain.find((t) => t.id === tile.terrainId) : undefined;

  return (
    <aside className="panel">
      <h2>Tile</h2>
      <dl>
        <dt>Hex</dt>
        <dd>{selectedHex ? `q ${selectedHex.q}, r ${selectedHex.r}` : '—'}</dd>
        <dt>Terrain</dt>
        <dd>{terrain ? terrain.name : '—'}</dd>
      </dl>
      <p className="hint">Select a unit or city, or click a tile to inspect it.</p>
    </aside>
  );
}
