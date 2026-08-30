import type { SphereDef } from '../schemas/civ';

/**
 * The Slavic sphere — reference sphere of the whole design (civ-switching.md §3). M3 authors only the
 * root and the first branch (Samo → Great Moravia → {Bohemia | Kievan Rus}) — enough to exercise
 * distinct civ traits, city-name pools, and, in M5, a real succession choice at era 2. The full era-0–7
 * table (and a second sphere to prove nothing is Slavic-hardcoded) is M6 content work; the schema is
 * already complete, so that milestone is pure authoring.
 *
 * Traits are intentionally differentiated so a civ switch visibly re-prices city yields (M3/M5):
 * Bohemia leans science (Prague, the studium), Kievan Rus leans production (the Dnieper trade towns).
 */
export const slavic: SphereDef = {
  id: 'slavic',
  name: 'Slavic',
  civs: [
    {
      id: 'samo',
      name: "Samo's Realm",
      adjective: 'Wendish',
      sphereId: 'slavic',
      eraIndex: 0,
      predecessors: [],
      traits: { cityYieldBonus: { production: 1 } },
      cityNames: ['Wogastisburg', 'Marobudum', 'Budorigum', 'Calisia', 'Setidava', 'Lugidunum'],
      flavor: {
        switchPrompt: "Unite the Wends under Samo's Realm?",
        description:
          'The first Slavic polity of record — a merchant-king’s federation of tribes holding the marches against Avars and Franks.',
      },
    },
    {
      id: 'moravia',
      name: 'Great Moravia',
      adjective: 'Moravian',
      sphereId: 'slavic',
      eraIndex: 1,
      predecessors: ['samo'],
      traits: { cityYieldBonus: { food: 1 } },
      cityNames: ['Velehrad', 'Nitra', 'Mikulčice', 'Devín', 'Olomouc', 'Bratislava'],
      flavor: {
        switchPrompt: 'Raise Great Moravia?',
        description:
          'The first great Slavic state, and the cradle of the Glagolitic letters brought by Cyril and Methodius.',
      },
    },
    {
      id: 'bohemia',
      name: 'Bohemia',
      adjective: 'Bohemian',
      sphereId: 'slavic',
      eraIndex: 2,
      predecessors: ['moravia'],
      traits: { cityYieldBonus: { science: 1 } },
      cityNames: ['Praha', 'Brno', 'Plzeň', 'Kutná Hora', 'Olomouc', 'Hradec Králové'],
      flavor: {
        switchPrompt: 'Become the Kingdom of Bohemia?',
        description:
          'The western Slavic crown — Latin-lettered, imperial-electoral, and home to central Europe’s first university.',
      },
    },
    {
      id: 'rus',
      name: 'Kievan Rus',
      adjective: 'Rusian',
      sphereId: 'slavic',
      eraIndex: 2,
      predecessors: ['moravia'],
      traits: { cityYieldBonus: { production: 1 } },
      cityNames: ['Kyiv', 'Novgorod', 'Chernihiv', 'Pereiaslav', 'Smolensk', 'Polotsk'],
      flavor: {
        switchPrompt: 'Gather the lands of Kievan Rus?',
        description:
          'The eastern Slavic federation along the Dnieper trade road — Orthodox-lettered after Vladimir’s baptism.',
      },
    },
  ],
};
