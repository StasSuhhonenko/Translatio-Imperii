'use client';

import Link from 'next/link';
import { useState } from 'react';
import { contentIndex } from '@historicism/content';
import { techCost, eraAt, isFinalEra } from '@historicism/engine';
import { useGameStore, selectLocalPlayer } from '../../store/gameStore';

const MAP_WIDTH = 26;
const MAP_HEIGHT = 18;

/** Top HUD bar (DOM overlay): era/turn/civ readout, research status, End Turn, and the new-game form. */
export default function Hud() {
  const game = useGameStore((s) => s.game);
  const localPlayerId = useGameStore((s) => s.localPlayerId);
  const player = useGameStore(selectLocalPlayer);
  const endTurn = useGameStore((s) => s.endTurn);
  const newGame = useGameStore((s) => s.newGame);
  const notice = useGameStore((s) => s.notice);
  const [seed, setSeed] = useState(game.seed);

  const civ = contentIndex.civById.get(player.civId);
  const research = player.research;
  const currentTech = research.currentTechId
    ? contentIndex.techById.get(research.currentTechId)
    : undefined;
  // A successor choice blocks END_TURN in the engine (design §6 step 2); the button reflects that.
  const myTurn = game.activePlayerId === localPlayerId && player.pendingChoice === null;

  // Era readout (M4): the era's name, plus how far into it we are while it can still end.
  const era = eraAt(game.currentEraIndex);
  const eraName = era ? era.name : `Era ${game.currentEraIndex + 1}`;
  const eraProgress = isFinalEra(game.currentEraIndex)
    ? ''
    : ` · ${game.eraTurnCounter}/${era ? era.lengthInTurns : '?'}`;

  return (
    <div className="hud">
      <div className="hud-row">
        <Link className="hud-link" href="/">
          ← Menu
        </Link>
        <div className="hud-stat">
          <span className="hud-label">Turn</span>
          <span className="hud-value">{game.turn}</span>
        </div>
        <div className="hud-stat">
          <span className="hud-label">Era</span>
          <span className="hud-value">
            {eraName}
            {eraProgress}
          </span>
        </div>
        <div className="hud-stat">
          <span className="hud-label">Civ</span>
          <span className="hud-value">{civ ? civ.name : player.civId}</span>
        </div>
        <div className="hud-stat">
          <span className="hud-label">Research</span>
          <span className="hud-value">
            {currentTech
              ? `${currentTech.name} ${research.progress}/${techCost(currentTech.id)}`
              : '— none —'}
          </span>
        </div>
        <button className="hud-end-turn" onClick={endTurn} disabled={!myTurn}>
          End Turn ▸
        </button>
      </div>
      <div className="hud-row hud-row-secondary">
        <form
          className="seed-form"
          onSubmit={(event) => {
            event.preventDefault();
            newGame({ seed, width: MAP_WIDTH, height: MAP_HEIGHT });
          }}
        >
          <input
            aria-label="Map seed"
            value={seed}
            onChange={(event) => setSeed(event.target.value)}
            placeholder="seed"
          />
          <button type="submit">New Game</button>
        </form>
        {notice ? <span className="hud-notice">{notice}</span> : null}
      </div>
    </div>
  );
}
