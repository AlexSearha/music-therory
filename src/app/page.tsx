import { Suspense } from 'react';
import Quintes from '@/components/Quintes';

// Squelette envoyé dans le HTML prérendu, remplacé par l'application dès que le navigateur l'a chargée.
function Squelette() {
  return (
    <>
      <header className="entete">
        <span className="logo">Quintes</span>
        <nav className="navigation" aria-label="Sections">
          <button disabled>Gammes</button>
          <button disabled>Trouver par les notes</button>
          <button disabled>Progression</button>
          <button disabled>Modulations</button>
          <button disabled>Palette</button>
          <button disabled>Au clavier</button>
          <button disabled>École</button>
        </nav>
      </header>
      <p className="chargement">Chargement…</p>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Squelette />}>
      <Quintes />
    </Suspense>
  );
}
