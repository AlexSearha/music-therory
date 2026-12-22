import { nomNote } from '@/lib/theorie/moteur';
import type { Cle, Hauteur } from '@/lib/ecole/commun';

// Ligne du bas de chaque clé, en pas diatoniques (7 × octave + lettre) : mi4, sol2, fa3, ré3.
const BAS: Record<Cle, number> = { sol: 30, fa: 18, ut3: 24, ut4: 22 };
const GLYPHE: Record<Cle, { t: string; dy: number }> = { sol: { t: '𝄞', dy: 0 }, fa: { t: '𝄢', dy: -6 }, ut3: { t: '𝄡', dy: 0 }, ut4: { t: '𝄡', dy: -12 } };
const NOMS_CLE: Record<Cle, string> = { sol: 'clé de sol', fa: 'clé de fa', ut3: 'clé d’ut 3e ligne', ut4: 'clé d’ut 4e ligne' };
const SIGNES: Record<string, string> = { '-2': '𝄫', '-1': '♭', '0': '', '1': '♯', '2': '𝄪' };

/** Une portée simple : une ou quelques notes, dans la clé de l'instrument, avec lignes supplémentaires. */
export function PorteeEcole({ cle, notes, accord = false, legende }: { cle: Cle; notes: Hauteur[]; accord?: boolean; legende?: string }) {
  const bas = BAS[cle];
  const pas = notes.map((n) => 7 * n.o + n.l - bas);                  // 0 = ligne du bas, 8 = ligne du haut
  const haut = Math.max(8, ...pas), basMin = Math.min(0, ...pas);
  const marge = 14, H = (haut - basMin) * 6 + 2 * marge + 22;
  const yLigne0 = marge + 14 + haut * 6;                         // y de la ligne du bas
  const y = (p: number) => yLigne0 - p * 6;
  const largeur = accord ? 200 : 120 + notes.length * 60;
  const x = (i: number) => (accord ? 120 : 120 + i * 60);
  return (
    <figure className="portee-ecole">
      <svg viewBox={`0 0 ${largeur} ${H}`} style={{ width: Math.min(largeur * 1.4, 520), maxWidth: '100%' }} role="img"
        aria-label={`${NOMS_CLE[cle]} : ${notes.map((n) => `${nomNote(n)}${n.o}`).join(', ')}`}>
        <g stroke="#6d6960" strokeWidth="1">
          {[0, 2, 4, 6, 8].map((p) => <line key={p} x1="10" x2={largeur - 10} y1={y(p)} y2={y(p)} />)}
        </g>
        <text className="musique" x="16" y={y(0) + GLYPHE[cle].dy} fontSize="48" fill="var(--texte)">{GLYPHE[cle].t}</text>
        {notes.map((n, i) => {
          const p = pas[i], cx = x(i), cy = y(p);
          const sup: number[] = [];
          for (let q = -2; q >= p; q -= 2) sup.push(q);
          for (let q = 10; q <= p; q += 2) sup.push(q);
          return (
            <g key={i}>
              {sup.map((q) => <line key={q} x1={cx - 13} x2={cx + 13} y1={y(q)} y2={y(q)} stroke="#6d6960" />)}
              {n.a !== 0 && <text className="musique" x={cx - 30} y={cy + (n.a < 0 ? 3.4 : 6.3)} fontSize="48" fill="var(--texte)">{SIGNES[String(n.a)]}</text>}
              <ellipse cx={cx} cy={cy} rx="7.4" ry="5.3" fill="none" stroke="var(--accent-clair)" strokeWidth="2.6" transform={`rotate(-20 ${cx} ${cy})`} />
            </g>
          );
        })}
      </svg>
      <figcaption className="aide">{NOMS_CLE[cle]}{legende ? ` · ${legende}` : ''}</figcaption>
    </figure>
  );
}
