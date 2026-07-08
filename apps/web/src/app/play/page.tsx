import Link from 'next/link';
import { ENGINE_VERSION } from '@historicism/engine';
import { content } from '@historicism/content';

/**
 * The game will mount its PixiJS canvas + HUD here starting in M2. For the M0 scaffold this
 * placeholder also confirms the full dependency chain resolves through the Next build:
 * apps/web → @historicism/engine → @historicism/content.
 */
export default function PlayPage() {
  return (
    <main className="play">
      <h1>/play</h1>
      <p className="note">The map canvas, HUD, and panels mount here starting in milestone M2.</p>
      <dl className="status">
        <dt>Engine version</dt>
        <dd>{ENGINE_VERSION}</dd>
        <dt>Terrain types</dt>
        <dd>{content.terrain.length}</dd>
        <dt>Units</dt>
        <dd>{content.units.length}</dd>
        <dt>Techs</dt>
        <dd>{content.techs.length}</dd>
        <dt>Cultural spheres</dt>
        <dd>{content.spheres.length}</dd>
      </dl>
      <Link className="back" href="/">
        ← Back
      </Link>
    </main>
  );
}
