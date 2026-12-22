// Éléments partagés par l'atelier d'harmonie : choix d'une tonalité, petit cycle des quintes, export et carnet.
import { useEffect, useRef, useState } from 'react';
import { mod12 } from '@/lib/theorie/moteur';
import { armureTon, conduire, memeTon, nomTon, tonDe, type Accord, type Mode, type Ton, type Voicing } from '@/lib/theorie/harmonie';
import { fichierMidi, nomDeFichier, telecharger } from '@/lib/midi';
import type { ElementCarnet } from '@/lib/etat';

const QUINTES = Array.from({ length: 12 }, (_, i) => mod12(i * 7));

/** Bouton qui ouvre la liste des 24 tonalités, rangées par le cycle des quintes. */
export function SelecteurTon({ ton, onChoisir, libelle }: { ton: Ton; onChoisir: (t: Ton) => void; libelle?: string }) {
  const [ouvert, setOuvert] = useState(false);
  const [mode, setMode] = useState<Mode>(ton.mode);
  const zone = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ouvert) return;
    const fermer = (e: MouseEvent) => { if (zone.current && !zone.current.contains(e.target as Node)) setOuvert(false); };
    const touche = (e: KeyboardEvent) => { if (e.key === 'Escape') setOuvert(false); };
    document.addEventListener('mousedown', fermer); document.addEventListener('keydown', touche);
    return () => { document.removeEventListener('mousedown', fermer); document.removeEventListener('keydown', touche); };
  }, [ouvert]);
  return (
    <div className="selecteur-ton" ref={zone}>
      {libelle && <span className="etiquette">{libelle}</span>}
      <button className="bouton choix-ton" aria-expanded={ouvert} onClick={() => { setMode(ton.mode); setOuvert(!ouvert); }}>{nomTon(ton)}</button>
      {ouvert && (
        <div className="liste-tons" role="dialog" aria-label="Choisir une tonalité">
          <div className="segment">
            {(['majeur', 'mineur'] as Mode[]).map((m) => <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{m === 'majeur' ? 'Majeur' : 'Mineur'}</button>)}
          </div>
          <div className="grille-tons">
            {QUINTES.map((pc) => {
              const t = tonDe(mode === 'majeur' ? pc : mod12(pc + 9), mode);
              return <button key={pc} aria-pressed={memeTon(t, ton)} onClick={() => { onChoisir(t); setOuvert(false); }}>{nomTon(t).replace(/ (majeur|mineur)$/, '')}</button>;
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/** Petit cycle des quintes : le trajet d'une tonalité à l'autre. */
export function MiniCercle({ de, vers }: { de: Ton; vers: Ton }) {
  const pos = (t: Ton) => mod12(armureTon(t));
  const p = (i: number, r: number) => { const a = (i * 30 * Math.PI) / 180; return [110 + r * Math.sin(a), 110 - r * Math.cos(a)]; };
  const a = armureTon(de), b = armureTon(vers);
  let d = b - a; if (d > 6) d -= 12; if (d < -6) d += 12;
  const [x0, y0] = p(pos(de), 76), [x1, y1] = p(pos(de) + d, 76);
  const nomsMaj = QUINTES.map((pc) => nomTon(tonDe(pc, 'majeur')).replace(' majeur', ''));
  const nomsMin = QUINTES.map((pc) => nomTon(tonDe(mod12(pc + 9), 'mineur')).replace(' mineur', '').toLowerCase());
  const point = (t: Ton, plein: boolean) => {
    const [x, y] = p(pos(t), t.mode === 'majeur' ? 92 : 60);
    return <g><circle cx={x} cy={y} r="15" fill={plein ? 'var(--accent)' : 'var(--accent-sombre)'} stroke="var(--accent)" strokeWidth="2" /></g>;
  };
  return (
    <svg width="150" height="150" viewBox="0 0 220 220" role="img" aria-label={`Cycle des quintes : de ${nomTon(de)} à ${nomTon(vers)}, ${Math.abs(d)} pas`} style={{ flex: 'none' }}>
      <circle cx="110" cy="110" r="104" fill="var(--panneau2)" stroke="var(--bord)" />
      <circle cx="110" cy="110" r="76" fill="none" stroke="var(--bord)" />
      {d !== 0 && <path d={`M${x0.toFixed(1)} ${y0.toFixed(1)} A76 76 0 0 ${d > 0 ? 1 : 0} ${x1.toFixed(1)} ${y1.toFixed(1)}`} fill="none" stroke="var(--accent)" strokeWidth="5" strokeLinecap="round" />}
      {point(de, false)}{point(vers, true)}
      <g fontSize="11" textAnchor="middle" dominantBaseline="middle">
        {nomsMaj.map((n, i) => { const [x, y] = p(i, 92); return <text key={n} x={x} y={y} fill="var(--clair)">{n}</text>; })}
      </g>
      <g fontSize="10" textAnchor="middle" dominantBaseline="middle">
        {nomsMin.map((n, i) => { const [x, y] = p(i, 60); return <text key={n} x={x} y={y} fill="var(--doux)">{n}</text>; })}
      </g>
    </svg>
  );
}

export const midisDe = (v: Voicing[]) => v.map((x) => x.map((n) => n.midi));
export const voicer = (accords: Accord[]) => conduire(accords);

/** Fichier MIDI d'une suite d'accords (une ronde chacun), à glisser dans Cubase. */
export function exporterAccords(titre: string, accords: number[][]) {
  telecharger(fichierMidi(accords.map((notes, i) => ({ debut: i * 4, duree: 4, notes })), 90, titre), `${nomDeFichier(titre)}.mid`);
}

export const nouvelElement = (titre: string, detail: string, accords: { nom: string; midis: number[] }[]): ElementCarnet =>
  ({ id: Math.random().toString(36).slice(2, 10), titre, detail, date: Date.now(), accords });
