import { describe, it, expect } from 'vitest';
import {
  availableTechs,
  isTechAvailable,
  prerequisitesMet,
  advanceResearch,
  techCost,
} from './research';
import type { ResearchState } from '../core/state';

const fresh: ResearchState = { currentTechId: null, progress: 0, completed: [] };

describe('tech availability', () => {
  it('offers only prerequisite-free techs at the start', () => {
    const available = availableTechs(fresh);
    expect(available).toContain('pottery');
    expect(available).toContain('mining');
    expect(available).not.toContain('writing'); // needs pottery
  });

  it('unlocks successors once prerequisites are completed', () => {
    const withPottery: ResearchState = { ...fresh, completed: ['pottery'] };
    expect(prerequisitesMet(withPottery, 'writing')).toBe(true);
    expect(isTechAvailable(withPottery, 'writing')).toBe(true);
    expect(isTechAvailable(withPottery, 'currency')).toBe(false); // needs writing
  });

  it('never re-offers a completed tech', () => {
    const done: ResearchState = { ...fresh, completed: ['pottery'] };
    expect(isTechAvailable(done, 'pottery')).toBe(false);
  });
});

describe('advanceResearch', () => {
  it('banks science and completes when funded', () => {
    const researching: ResearchState = { currentTechId: 'pottery', progress: 0, completed: [] };
    const partial = advanceResearch(researching, techCost('pottery') - 1);
    expect(partial.completedTechId).toBeNull();
    expect(partial.research.progress).toBe(techCost('pottery') - 1);

    const done = advanceResearch(partial.research, 1);
    expect(done.completedTechId).toBe('pottery');
    expect(done.research.completed).toContain('pottery');
    expect(done.research.currentTechId).toBeNull();
  });

  it('does nothing without a current tech', () => {
    const advance = advanceResearch(fresh, 100);
    expect(advance.completedTechId).toBeNull();
    expect(advance.research).toBe(fresh);
  });
});
