import { useMemo } from 'react';
import { EPELLATION_BEMOLS, EPELLATION_DIESES, FR, midisGamme, nomNote, reconnaitre, titreGamme, type Resultat, type Tonique } from '@/lib/theorie/moteur';
import { jouerGamme } from '@/lib/audio';
import { MiniEmpreinte } from './Empreinte';
import { Lecture } from './Icones';

const BLANCHES = [0, 2, 4, 5, 7, 9, 11];
const NOIRES: [number, number][] = [[1, 0], [3, 1], [6, 3], [8, 4], [10, 5]];

interface Props { selection: number[]; dieses: boolean; onSelection: (s: number[]) => void; onOuvrir: (ton: Tonique, gammeId: string) => void }

/** Trouver les gammes qui contiennent un ensemble de notes. */
export function VueNotes({ selection, dieses, onSelection, onOuvrir }: Props) {
  const ep = dieses ? EPELLATION_DIESES : EPELLATION_BEMOLS;
  const basculer = (pc: number) => onSelection(selection.includes(pc) ? selection.filter((x) => x !== pc) : [...selection, pc]);
  const res = useMemo(() => (selection.length >= 2 ? reconnaitre(selection) : []), [selection]);
  const courantes = res.filter((r) => r.courante).slice(0, 8), autres = res.filter((r) => !r.courante).slice(0, 24);
  const ligne = (r: Resultat, principal: boolean) => {
    const ton = ep[r.t], nom = titreGamme(ton, r.g);
    return (
      <div key={`${r.t}-${r.g.id}`} className="resultat">
        <div><strong>{nom}</strong><MiniEmpreinte gamme={r.g} /></div>
        <button className="bouton-icone" aria-label={`Écouter ${nom}`} onClick={() => jouerGamme(midisGamme(r.g, r.t))}><Lecture /></button>
        <button className={`bouton ${principal ? 'secondaire' : ''}`} onClick={() => onOuvrir(ton, r.g.id)}>Ouvrir</button>
      </div>
    );
  };
  return (
    <div className="vue-etroite">
      <div>
        <h1 className="titre-serif">Quelle gamme contient ces notes ?</h1>
        <p className="description" style={{ marginTop: 8 }}>Clique les notes de ta mélodie ou de tes accords. Les gammes qui les contiennent toutes s’affichent, sur toutes les toniques.</p>
      </div>
      <div className="carte" style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-end' }}>
        <div className="defile" style={{ maxWidth: '100%' }}><div className="clavier" style={{ width: 476, height: 180 }} role="group" aria-label="Notes à chercher">
          {BLANCHES.map((pc, i) => (
            <button key={pc} className="touche blanche" aria-pressed={selection.includes(pc)} aria-label={`Ajouter ou retirer ${FR[i]}`} onClick={() => basculer(pc)}
              style={{ left: i * 68, width: 67, background: selection.includes(pc) ? 'var(--accent)' : 'var(--texte)', fontSize: 14 }}>{FR[i]}</button>
          ))}
          {NOIRES.map(([pc, i]) => (
            <button key={pc} className="touche noire" aria-pressed={selection.includes(pc)} aria-label={`Ajouter ou retirer ${nomNote(EPELLATION_DIESES[pc])} ou ${nomNote(EPELLATION_BEMOLS[pc])}`} onClick={() => basculer(pc)}
              style={{ left: (i + 1) * 68 - 20, width: 40, background: selection.includes(pc) ? 'var(--accent)' : '#2a2825', fontSize: 11 }}>{selection.includes(pc) ? nomNote(ep[pc]) : ''}</button>
          ))}
        </div></div>
        <div style={{ flex: 1, minWidth: 240, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="etiquette">Notes choisies</span>
          <span style={{ fontSize: 22, fontWeight: 600 }}>{selection.length ? selection.slice().sort((a, b) => a - b).map((pc) => nomNote(ep[pc])).join(' · ') : 'Aucune'}</span>
          <span className="aide" style={{ fontSize: 13 }}>{selection.length < 2 ? 'Choisis au moins deux notes.' : `${res.length} gamme${res.length > 1 ? 's' : ''} possible${res.length > 1 ? 's' : ''}${res.length > 32 ? ", les plus probables d'abord" : ''}`}</span>
          <button className="bouton" style={{ alignSelf: 'flex-start' }} onClick={() => onSelection([])} disabled={!selection.length}>Tout effacer</button>
        </div>
      </div>
      {res.length > 0 && (
        <>
          {courantes.length > 0 && <><h2 style={{ margin: 0, fontSize: 16 }}>Les plus courantes</h2><div className="resultats">{courantes.map((r) => ligne(r, true))}</div></>}
          {autres.length > 0 && <><h2 style={{ margin: '8px 0 0', fontSize: 16 }}>Autres possibilités</h2><div className="resultats">{autres.map((r) => ligne(r, false))}</div></>}
        </>
      )}
      {selection.length >= 2 && res.length === 0 && <p className="aide" style={{ fontSize: 14 }}>Aucune gamme connue ne contient toutes ces notes. Retire une note, ou cherche dans « Toutes les combinaisons » depuis le choix de gamme.</p>}
    </div>
  );
}
