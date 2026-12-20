import { FR, nomNote, type Degre, type Note } from '@/lib/theorie/moteur';

const BLANCHES = [0, 2, 4, 5, 7, 9, 11];
const NOIRES: [number, number][] = [[1, 0], [3, 1], [6, 3], [8, 4], [10, 5]];
const NOMS_NOIRES: Record<number, string> = { 1: 'do♯ ou ré♭', 3: 'ré♯ ou mi♭', 6: 'fa♯ ou sol♭', 8: 'sol♯ ou la♭', 10: 'la♯ ou si♭' };

interface Props { notes: Note[]; degres: Degre[]; accordPcs: number[]; onJouer: (midi: number) => void }

/** Clavier d'une octave : couleurs de la gamme, points sur les notes de l'accord choisi. */
export function Clavier({ notes, degres, accordPcs, onJouer }: Props) {
  const touche = (pc: number) => notes.findIndex((n) => (n.pc % 1 ? Math.ceil(n.pc) % 12 : n.pc) === pc);
  const marquees = new Set(accordPcs.map((p) => (p % 1 ? Math.ceil(p) % 12 : p)));
  const fond = (pc: number, noire: boolean) => {
    const k = touche(pc);
    if (k < 0) return noire ? '#2a2825' : 'var(--texte)';
    if (k === 0) return 'var(--accent)';
    if (notes[k].pc % 1) return 'var(--quart)';
    if (degres[k].alt) return 'var(--accent-clair)';
    return noire ? '#b86a2e' : '#f0b27f';
  };
  const nom = (pc: number) => { const k = touche(pc); return k < 0 ? '' : nomNote(notes[k]); };
  const quarts = notes.some((n) => n.pc % 1);
  return (
    <div className="carte">
      <div className="ligne-titre etiquette" style={{ marginBottom: 10 }}><span>Clavier</span><span>Clique pour écouter</span></div>
      <div className="defile"><div className="clavier" style={{ width: 364 }}>
        {BLANCHES.map((pc, i) => (
          <button key={pc} className="touche blanche" style={{ left: i * 52, width: 51, background: fond(pc, false) }} aria-label={`Jouer ${FR[i]}`} onClick={() => onJouer(60 + pc)}>
            {marquees.has(pc) && <span className="point" />}<span>{nom(pc)}</span>
          </button>
        ))}
        {NOIRES.map(([pc, i]) => (
          <button key={pc} className="touche noire" style={{ left: (i + 1) * 52 - 15, width: 30, background: fond(pc, true) }} aria-label={`Jouer ${NOMS_NOIRES[pc]}`} onClick={() => onJouer(60 + pc)}>
            {marquees.has(pc) && <span className="point" style={{ width: 7, height: 7 }} />}<span>{nom(pc)}</span>
          </button>
        ))}
      </div></div>
      <div className="legende">
        <span><i className="pastille" style={{ background: 'var(--accent)' }} />Tonique</span>
        <span><i className="pastille" style={{ background: 'var(--accent-clair)' }} />Note qui fait la couleur</span>
        <span><i className="point" style={{ background: 'var(--texte)' }} />Notes de l’accord</span>
        {quarts && <span><i className="pastille" style={{ background: 'var(--quart)' }} />Quart de ton (approché)</span>}
      </div>
    </div>
  );
}
