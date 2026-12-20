import { NomNote, nomNote, type Tonique, type Armure } from '@/lib/theorie/moteur';

const MAJ: Tonique[] = [[0, 0], [4, 0], [1, 0], [5, 0], [2, 0], [6, 0], [3, 1], [1, -1], [5, -1], [2, -1], [6, -1], [3, 0]].map(([l, a]) => ({ l, a }));
const MIN: Tonique[] = [[5, 0], [2, 0], [6, 0], [3, 1], [0, 1], [4, 1], [1, 1], [6, -1], [3, 0], [0, 0], [4, 0], [1, 0]].map(([l, a]) => ({ l, a }));
const pt = (r: number, deg: number) => { const a = (deg * Math.PI) / 180; return `${(220 + r * Math.cos(a)).toFixed(1)} ${(220 + r * Math.sin(a)).toFixed(1)}`; };
const secteur = (r0: number, r1: number, c: number) => `M${pt(r1, c - 15)} A${r1} ${r1} 0 0 1 ${pt(r1, c + 15)} L${pt(r0, c + 15)} A${r0} ${r0} 0 0 0 ${pt(r0, c - 15)}Z`;
const meme = (a: Tonique, b: Tonique) => a.l === b.l && a.a === b.a;

interface Props { ton: Tonique; gammeId: string; armure: Armure; onChoisir: (ton: Tonique, gammeId: string) => void }

/** Carte des tonalités : un clic donne la tonalité majeure (extérieur) ou mineure (intérieur). */
export function CercleQuintes({ ton, gammeId, armure, onChoisir }: Props) {
  const idx = ((armure.s % 12) + 12) % 12;
  const mineur = ['mineur', 'harmonique', 'melodique'].includes(gammeId);
  const voisin = (i: number) => i === (idx + 1) % 12 || i === (idx + 11) % 12;
  const pct = (v: number) => `${(v / 440) * 100}%`;
  return (
    <div className="carte cercle-carte">
      <div className="etiquette" style={{ alignSelf: 'stretch', display: 'flex', justifyContent: 'space-between', padding: '0 6px' }}>
        <span>Carte des tonalités</span><span>Cycle des quintes</span>
      </div>
      <div className="cercle">
        <svg viewBox="0 0 440 440" aria-hidden="true">
          {MAJ.map((_, i) => {
            const c = -90 + i * 30;
            const majSel = i === idx && gammeId === 'majeur' && meme(MAJ[i], ton);
            const minSel = i === idx && mineur && meme(MIN[i], ton);
            return (
              <g key={i} stroke="var(--panneau)" strokeWidth="2">
                <path d={secteur(150, 212, c)} fill={majSel ? 'var(--accent)' : i === idx ? 'var(--accent-moyen)' : voisin(i) ? '#3a2b1d' : '#24221e'} />
                <path d={secteur(100, 150, c)} fill={minSel ? 'var(--accent)' : i === idx ? '#4a301a' : voisin(i) ? '#2f2419' : '#1f1d1a'} />
              </g>
            );
          })}
        </svg>
        {MAJ.map((t, i) => {
          const a = ((-90 + i * 30) * Math.PI) / 180;
          const majSel = i === idx && gammeId === 'majeur' && meme(t, ton);
          const minSel = i === idx && mineur && meme(MIN[i], ton);
          return [
            <button key={`M${i}`} className="cle" aria-label={`${NomNote(t)} majeur`} onClick={() => onChoisir(t, 'majeur')}
              style={{ left: pct(220 + 181 * Math.cos(a)), top: pct(220 + 181 * Math.sin(a)), fontSize: i === 6 ? 12 : 15, fontWeight: 600, color: majSel ? 'var(--sur-accent)' : 'var(--texte)' }}>
              {i === 6 ? 'Fa♯\nSol♭' : NomNote(t)}
            </button>,
            <button key={`m${i}`} className="cle" aria-label={`${nomNote(MIN[i])} mineur`} onClick={() => onChoisir(MIN[i], 'mineur')}
              style={{ left: pct(220 + 125 * Math.cos(a)), top: pct(220 + 125 * Math.sin(a)), fontSize: 12, fontWeight: 500, color: minSel ? 'var(--sur-accent)' : '#c9c4b8' }}>
              {i === 6 ? 'ré♯ m' : `${nomNote(MIN[i])} m`}
            </button>,
          ];
        })}
        <div className="centre">
          <span className="musique">{armure.s === 0 ? '♮' : `${Math.abs(armure.s)} ${armure.s > 0 ? '♯' : '♭'}`}</span>
          <span style={{ fontSize: 12, color: 'var(--clair)', maxWidth: 150 }}>{armure.texte}{armure.conseillee ? ' (conseillée)' : ''}</span>
        </div>
      </div>
      <p className="aide" style={{ textAlign: 'center', padding: '0 10px' }}>
        Clique une tonalité : anneau extérieur en majeur, anneau intérieur en mineur. Les tonalités voisines partagent presque toutes leurs notes.
      </p>
    </div>
  );
}
