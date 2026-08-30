import type { TechDef } from './schemas/tech';

/**
 * A small generic tech tree (M3) — enough to exercise research, prerequisites, and progression without
 * committing to the eventual era-aligned tree. Two roots (pottery, mining) branch into a handful of
 * follow-ons. Costs scale gently so a starting city researches the roots in a few turns.
 */
export const techs: readonly TechDef[] = [
  { id: 'pottery', name: 'Pottery', cost: 20, prerequisites: [] },
  { id: 'mining', name: 'Mining', cost: 20, prerequisites: [] },
  { id: 'animal-husbandry', name: 'Animal Husbandry', cost: 25, prerequisites: ['pottery'] },
  { id: 'writing', name: 'Writing', cost: 35, prerequisites: ['pottery'] },
  { id: 'bronze-working', name: 'Bronze Working', cost: 35, prerequisites: ['mining'] },
  { id: 'currency', name: 'Currency', cost: 50, prerequisites: ['writing'] },
];
