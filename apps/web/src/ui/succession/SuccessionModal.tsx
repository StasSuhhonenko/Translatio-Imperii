'use client';

import { contentIndex } from '@historicism/content';
import type { CivDef, YieldDelta } from '@historicism/content';
import { eraAt } from '@historicism/engine';
import type { SuccessionCandidate } from '@historicism/engine';
import { useGameStore, selectLocalPlayer } from '../../store/gameStore';

/**
 * The succession modal — the narrative beat of the game (design §6 step 3).
 *
 * SCOPE GUARD (PLAN §5): candidates render **unranked, in the order the resolver returned them**,
 * which is sphere-file data order. Nothing here sorts, scores, highlights, or recommends. When the
 * recommendation engine exists it populates `candidate.recommendation` and this component starts
 * explaining a pick — an additive change, which is the entire point of that optional field.
 *
 * A sole candidate still shows the modal: it is the story moment, not a form to skip (design §6).
 */
export default function SuccessionModal() {
  const player = useGameStore(selectLocalPlayer);
  const game = useGameStore((s) => s.game);
  const chooseSuccessor = useGameStore((s) => s.chooseSuccessor);

  const choice = player.pendingChoice;
  if (choice === null) {
    return null;
  }

  const era = eraAt(game.currentEraIndex);
  const outgoing = contentIndex.civById.get(player.civId);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="succession-title">
      <div className="modal">
        <header className="modal-header">
          <p className="modal-eyebrow">{era ? `The ${era.name} begins` : 'A new era begins'}</p>
          <h2 id="succession-title">
            {outgoing ? `${outgoing.name} has run its course.` : 'Your realm has run its course.'}
          </h2>
          <p className="modal-lede">Choose the realm your people become.</p>
        </header>

        <div className="candidates">
          {choice.candidates.map((candidate) => (
            <CandidateCard
              key={candidate.civId}
              candidate={candidate}
              onChoose={() => chooseSuccessor(candidate.civId)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function CandidateCard({
  candidate,
  onChoose,
}: {
  candidate: SuccessionCandidate;
  onChoose: () => void;
}) {
  const civ = contentIndex.civById.get(candidate.civId);
  if (civ === undefined) {
    return null;
  }

  return (
    <article className="candidate">
      <h3>{civ.name}</h3>
      <p className="candidate-flavor">{civ.flavor.description}</p>
      <p className="candidate-traits">{traitPreview(civ)}</p>
      <button className="candidate-choose" onClick={onChoose}>
        {civ.flavor.switchPrompt}
      </button>
    </article>
  );
}

/** A civ's active traits in one line — the trait preview the modal owes the player (PLAN §5). */
function traitPreview(civ: CivDef): string {
  const bonus: YieldDelta = civ.traits.cityYieldBonus;
  const parts = (['food', 'production', 'science'] as const)
    .filter((key) => (bonus[key] ?? 0) !== 0)
    .map((key) => `+${bonus[key]} ${key}`);
  return parts.length === 0 ? 'No yield bonus' : `${parts.join(' · ')} in every city`;
}
