import { contentIndex } from '@historicism/content';
import type { TechId } from '@historicism/content';
import type { ResearchState } from '../core/state';

/**
 * Tech research (M3). A player banks science (summed from their cities) into `currentTechId`; when it
 * reaches the tech's `cost` the tech joins `completed` and the slot clears for the next `SET_RESEARCH`.
 * Availability is pure graph adjacency over content: a tech is researchable once every prerequisite is
 * completed and it is not already known.
 */

export function techCost(techId: TechId): number {
  return contentIndex.techById.get(techId)?.cost ?? Infinity;
}

export function isTechCompleted(research: ResearchState, techId: TechId): boolean {
  return research.completed.includes(techId);
}

export function prerequisitesMet(research: ResearchState, techId: TechId): boolean {
  const tech = contentIndex.techById.get(techId);
  if (tech === undefined) {
    return false;
  }
  return tech.prerequisites.every((prereq) => research.completed.includes(prereq));
}

/** A tech is available to pick if it exists, is unknown, and all its prerequisites are completed. */
export function isTechAvailable(research: ResearchState, techId: TechId): boolean {
  return (
    contentIndex.techById.has(techId) &&
    !isTechCompleted(research, techId) &&
    prerequisitesMet(research, techId)
  );
}

export function availableTechs(research: ResearchState): TechId[] {
  return [...contentIndex.techById.keys()].filter((id) => isTechAvailable(research, id));
}

export interface ResearchAdvance {
  readonly research: ResearchState;
  readonly completedTechId: TechId | null;
}

/**
 * Bank `science` into the current tech and complete it if funded. Pure. Science with no current tech is
 * simply not banked (the player chooses what to research). Leftover past a completion is dropped — a
 * deliberate skeleton simplification, not an overflow to the next tech.
 */
export function advanceResearch(research: ResearchState, science: number): ResearchAdvance {
  const techId = research.currentTechId;
  if (techId === null || science <= 0) {
    return { research, completedTechId: null };
  }
  const progress = research.progress + science;
  if (progress < techCost(techId)) {
    return { research: { ...research, progress }, completedTechId: null };
  }
  return {
    research: {
      currentTechId: null,
      progress: 0,
      completed: [...research.completed, techId],
    },
    completedTechId: techId,
  };
}
