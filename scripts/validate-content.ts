import { content } from '@historicism/content';

/**
 * Content-integrity validation — run in CI and prebuild (wired into the pipeline in M6).
 *
 * Importing `content` above already runs the module-load Zod validation, which throws if the
 * registry envelope is malformed. The deeper graph-integrity checks (PLAN §4) are authored in M6
 * alongside the Slavic and Germanic spheres:
 *   - every `predecessors[]` entry exists, is in the same sphere, and has `eraIndex` exactly one less;
 *   - every sphere has at least one era-0 root;
 *   - every non-final-era civ has at least one successor (no dead ends);
 *   - city-name pools are non-empty and unique within a civ.
 */
function main(): void {
  const errors: string[] = [];

  // M6: run graph-integrity checks over `content.spheres` and push failures into `errors`.

  if (errors.length > 0) {
    const report = errors.map((e) => `  - ${e}`).join('\n');
    console.error(`Content validation FAILED:\n${report}`);
    process.exit(1);
  }

  const counts = {
    terrain: content.terrain.length,
    units: content.units.length,
    techs: content.techs.length,
    spheres: content.spheres.length,
  };
  console.log(`Content OK: ${JSON.stringify(counts)}`);
}

main();
