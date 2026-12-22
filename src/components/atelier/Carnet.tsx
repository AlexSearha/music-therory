import { useEffect } from 'react';
import type { ElementCarnet } from '@/lib/etat';
import { jouerAccords } from '@/lib/audio';
import { Fermer, Lecture } from '../Icones';
import { exporterAccords } from './Communs';

interface Props { carnet: ElementCarnet[]; onCarnet: (c: ElementCarnet[]) => void; onFermer: () => void }

/** Les idées gardées : modulations, couleurs, passages joués au clavier. */
export function Carnet({ carnet, onCarnet, onFermer }: Props) {
  useEffect(() => {
    const touche = (e: KeyboardEvent) => { if (e.key === 'Escape') onFermer(); };
    document.addEventListener('keydown', touche);
    return () => document.removeEventListener('keydown', touche);
  }, [onFermer]);
  return (
    <div className="voile" onMouseDown={(e) => { if (e.target === e.currentTarget) onFermer(); }}>
      <div className="fenetre" role="dialog" aria-modal="true" aria-labelledby="titre-carnet">
        <div className="ligne-titre" style={{ marginBottom: 0 }}>
          <h2 id="titre-carnet" className="titre-serif">Carnet</h2>
          <button className="bouton-icone" aria-label="Fermer" onClick={onFermer}><Fermer /></button>
        </div>
        {!carnet.length && <p className="aide" style={{ fontSize: 14 }}>Rien pour l’instant. « Garder dans le carnet » sur une modulation, une couleur ou un passage joué au clavier : tout est rangé ici, dans ce navigateur.</p>}
        <div className="pile" style={{ gap: 10 }}>
          {carnet.map((x) => (
            <div key={x.id} className="element-carnet">
              <div style={{ flex: 1, minWidth: 220 }}>
                <strong>{x.titre}</strong>
                <div className="aide" style={{ fontSize: 13 }}>{x.detail} · {new Date(x.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</div>
                <div style={{ marginTop: 4 }}>{x.accords.map((a) => a.nom).join('  →  ')}</div>
              </div>
              <button className="bouton petit principal" onClick={() => jouerAccords(x.accords.map((a) => a.midis), 1.2)}><Lecture />Écouter</button>
              <button className="bouton petit" onClick={() => exporterAccords(x.titre, x.accords.map((a) => a.midis))}>MIDI</button>
              <button className="bouton petit" onClick={() => onCarnet(carnet.filter((y) => y.id !== x.id))}>Retirer</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
