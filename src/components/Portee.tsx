import { nomNote, type Armure, type Degre, type Note, type Tonique } from '@/lib/theorie/moteur';

// Repères (calés sur la police Noto Music à 48 px, interligne de 12 px) :
// clé de sol : ligne du bas = mi4 (pas diatonique 30) ; clé de fa : ligne du bas = sol2 (18).
const yS = (d: number) => 98 - (d - 30) * 6;
const yF = (d: number) => 218 - (d - 18) * 6;
const POS_D = [38, 35, 39, 36, 33, 37, 34];
const POS_B = [34, 37, 33, 36, 32, 35, 31];

interface Glyphe { x: number; y: number; t: string; inverse?: boolean }
interface Ronde { x: number; y: number; couleur: string; ligne?: number; lx?: [number, number] }

interface Props { ton: Tonique; notes: Note[]; degres: Degre[]; armure: Armure; accord?: { nom: string; chiffre: string; membres: number[] } }

/** Grand portée : armure, gamme en clé de sol, accord choisi en clé de fa. */
export function Portee({ ton, notes, degres, armure, accord }: Props) {
  const s = armure.s, N = notes.length;
  const glyphes: Glyphe[] = [], rondes: Ronde[] = [], noms: { x: number; nom: string; tonique: boolean }[] = [];
  for (let i = 0; i < Math.abs(s); i++) {
    const d = s > 0 ? POS_D[i] : POS_B[i], dy = s > 0 ? 6.3 : 3.4, t = s > 0 ? '♯' : '♭', x = 62 + i * 13;
    glyphes.push({ x, y: yS(d) + dy, t }, { x, y: yF(d - 14) + dy, t });
  }
  const signe = (a: number, x: number, y: number) => {
    const g = (t: string, xx: number, dy: number, inverse = false) => glyphes.push({ x: xx, y: y + dy, t, inverse });
    if (a === 0) g('♮', x - 24, 6.3);
    else if (a === 1 || a === 0.5 || a === 1.5) g('♯', x - 24, 6.3);
    else if (a === 2) g('𝄪', x - 24, 6.3);
    else if (a === -1) g('♭', x - 22, 3.4);
    else if (a === -2) g('𝄫', x - 30, 3.4);
    else if (a === -0.5) g('♭', x - 22, 3.4, true); // demi-bémol : bémol inversé
    else if (a === -1.5) { g('♭', x - 32, 3.4); g('♭', x - 21, 3.4, true); }
  };
  // Altérations accidentelles : par rapport à l'armure, ou à la note précédente sur la même ligne
  let deja: Record<number, number> = {};
  const alteration = (n: Note, d: number, x: number, y: number) => {
    const attendu = d in deja ? deja[d] : armure.alt[n.l];
    if (n.a !== attendu) signe(n.a, x, y);
    deja[d] = n.a;
  };
  const x0 = 62 + Math.abs(s) * 13 + 34, ecart = (480 - x0) / (N + 1);
  for (let k = 0; k <= N; k++) {
    const n = notes[k % N], d = 28 + ton.l + (k === N ? 7 : degres[k].deg - 1);
    const x = Math.round(x0 + ecart * k + ecart / 2), y = yS(d);
    const ligne = d <= 28 ? 28 : d >= 40 ? 40 : undefined;
    rondes.push({ x, y, couleur: k % N === 0 ? 'var(--accent)' : degres[k % N].alt ? 'var(--accent-clair)' : 'var(--texte)', ligne: ligne !== undefined ? yS(ligne) : undefined, lx: [x - 12, x + 12] });
    alteration(n, d, x, y);
    noms.push({ x, nom: nomNote(n), tonique: k % N === 0 });
  }
  if (accord) {
    deja = {};
    const r = notes[accord.membres[0]];
    let d = (r.l <= 2 ? 21 : 14) + r.l;
    accord.membres.forEach((k, j) => {
      const n = notes[k];
      if (j > 0) { const e = (((n.l - notes[accord.membres[j - 1]].l) % 7) + 7) % 7; d += e === 0 ? 7 : e; }
      const y = yF(d);
      rondes.push({ x: 572, y, couleur: j === 0 ? 'var(--accent)' : 'var(--texte)', ligne: d >= 28 ? yF(28) : undefined, lx: [560, 584] });
      alteration(n, d, 572, y);
    });
  }
  const lignes = [50, 62, 74, 86, 98, 170, 182, 194, 206, 218];
  return (
    <div className="carte portee-carte">
      <div className="ligne-titre etiquette" style={{ marginBottom: 2 }}>
        <span>Partition</span><span>{accord ? `La gamme, puis l'accord ${accord.chiffre}` : 'La gamme'}</span>
      </div>
      <svg className="portee" viewBox="0 0 660 250" role="img" aria-label={`Partition : ${notes.map(nomNote).join(', ')}${accord ? `, puis l'accord ${accord.nom}` : ''}`}>
        <g stroke="#6d6960" strokeWidth="1">
          {lignes.map((y) => <line key={y} x1="14" x2="650" y1={y} y2={y} />)}
          <line x1="14" x2="14" y1="50" y2="218" /><line x1="650" x2="650" y1="50" y2="218" />
          <line x1="500" x2="500" y1="50" y2="98" /><line x1="500" x2="500" y1="170" y2="218" />
        </g>
        <g className="musique" fill="var(--texte)" fontSize="48">
          <text x="20" y="98">𝄞</text>
          <text x="20" y="212">𝄢</text>
          {glyphes.map((g, i) => (
            <text key={i} x={g.x} y={g.y} transform={g.inverse ? `matrix(-1 0 0 1 ${2 * g.x + 14.8} 0)` : undefined}>{g.t}</text>
          ))}
        </g>
        {rondes.map((r, i) => (
          <g key={i}>
            {r.ligne !== undefined && r.lx && <line x1={r.lx[0]} x2={r.lx[1]} y1={r.ligne} y2={r.ligne} stroke="#6d6960" />}
            <ellipse cx={r.x} cy={r.y} rx="7.4" ry="5.3" fill="none" stroke={r.couleur} strokeWidth="2.6" transform={`rotate(-20 ${r.x} ${r.y})`} />
          </g>
        ))}
        <g fontFamily="Inter, system-ui, sans-serif" fontSize="12" textAnchor="middle">
          {noms.map((n, i) => <text key={i} x={n.x} y="140" fill={n.tonique ? 'var(--accent)' : 'var(--doux)'}>{n.nom}</text>)}
          {accord && <text x="575" y="140" fill="var(--accent-clair)">{accord.nom}</text>}
        </g>
      </svg>
    </div>
  );
}
