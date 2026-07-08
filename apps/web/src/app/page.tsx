import Link from 'next/link';

export default function LandingPage() {
  return (
    <main className="landing">
      <h1>Translatio Imperii</h1>
      <p className="tagline">
        A 4X strategy game where your civilization is a lineage, not a costume. At each era you
        become a real historical successor — Great Moravia to Bohemia, Muscovy to the Russian Empire
        — never a leap across history.
      </p>
      <Link className="cta" href="/play">
        Enter the map →
      </Link>
      <footer>
        Early scaffold (milestone M0). The map, cities, and the civ-switching mechanic arrive in
        later milestones.
      </footer>
    </main>
  );
}
