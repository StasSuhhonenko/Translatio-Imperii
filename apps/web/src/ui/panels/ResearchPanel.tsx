'use client';

import { contentIndex } from '@historicism/content';
import { availableTechs, techCost } from '@historicism/engine';
import { useGameStore, selectLocalPlayer } from '../../store/gameStore';

/** Research picker (DOM overlay): current tech + progress, and the list of currently-available techs. */
export default function ResearchPanel() {
  const player = useGameStore(selectLocalPlayer);
  const setResearch = useGameStore((s) => s.setResearch);
  const research = player.research;

  const current = research.currentTechId
    ? contentIndex.techById.get(research.currentTechId)
    : undefined;
  const options = availableTechs(research).map((id) => contentIndex.techById.get(id)!);

  return (
    <aside className="panel research-panel">
      <h2>Research</h2>
      <div className="build-status">
        {current
          ? `${current.name} — ${research.progress}/${techCost(current.id)}`
          : 'Choose a technology'}
      </div>
      <div className="build-options">
        {options.length === 0 ? (
          <span className="hint">All available techs researched.</span>
        ) : (
          options.map((tech) => (
            <button
              key={tech.id}
              className={research.currentTechId === tech.id ? 'chip chip-active' : 'chip'}
              onClick={() => setResearch(tech.id)}
            >
              {tech.name} ({tech.cost})
            </button>
          ))
        )}
      </div>
      {research.completed.length > 0 ? (
        <div className="research-done">Known: {research.completed.join(', ')}</div>
      ) : null}
    </aside>
  );
}
