import type { Gamme } from '@/lib/theorie/catalogue';
import { EPELLATION_BEMOLS, EPELLATION_DIESES, analyse, autresNoms, nomNote, pcDe, titreGamme, type Tonique } from '@/lib/theorie/moteur';
import { Empreinte } from './Empreinte';
import { Lecture } from './Icones';

interface Props {
  ton: Tonique; gamme: Gamme; dieses: boolean;
  onEcouter: () => void; onChanger: () => void; onTonique: (t: Tonique) => void; onDieses: () => void;
}

/** En-tête de la gamme : nom, couleur en mots simples, empreinte, choix de la tonique. */
export function FicheGamme({ ton, gamme, dieses, onEcouter, onChanger, onTonique, onDieses }: Props) {
  const A = analyse(gamme), tonPc = pcDe(ton), aussi = autresNoms(gamme);
  const epellation = dieses ? EPELLATION_DIESES : EPELLATION_BEMOLS;
  return (
    <section className="carte fiche" aria-labelledby="titre-gamme">
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 16px' }}>
        <h1 id="titre-gamme" className="titre-serif">{titreGamme(ton, gamme)}</h1>
        <button className="bouton principal grand" onClick={onEcouter}><Lecture />Écouter</button>
        <button className="bouton secondaire grand" onClick={onChanger}>Changer de gamme</button>
      </div>
      <p className="description">{A.description}</p>
      {(A.tags.length > 0 || aussi) && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          {A.tags.map((t) => <span key={t} className="tag">{t}</span>)}
          {aussi && <span style={{ fontSize: 12, color: 'var(--doux)', marginLeft: 4 }}>{aussi}</span>}
        </div>
      )}
      <Empreinte gamme={gamme} />
      <div className="toniques" role="group" aria-label="Tonique">
        <span className="aide" style={{ marginRight: 6 }}>Tonique</span>
        {epellation.map((t, pc) => (
          <button key={pc} aria-pressed={pc === tonPc} onClick={() => onTonique(t)}>{nomNote(t)}</button>
        ))}
        <button onClick={onDieses} style={{ color: 'var(--doux)', fontWeight: 400, fontSize: 12 }} aria-label="Écrire les touches noires en dièses ou en bémols">
          {dieses ? 'Écrire en ♭' : 'Écrire en ♯'}
        </button>
      </div>
    </section>
  );
}
