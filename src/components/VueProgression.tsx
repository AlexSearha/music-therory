import { useMemo } from 'react';
import type { Gamme } from '@/lib/theorie/catalogue';
import { accordsAbsolus, estTonale, modulations, presque, suites, titreGamme, type AccordAbsolu, type Tonique } from '@/lib/theorie/moteur';
import { jouerAccord, jouerAccords } from '@/lib/audio';
import { Lecture } from './Icones';

interface Props {
  ton: Tonique; gamme: Gamme; septiemes: boolean;
  progression: (AccordAbsolu | null)[]; mesure: number;
  onProgression: (p: (AccordAbsolu | null)[], mesure?: number) => void; onMesure: (m: number) => void;
  onChangerGamme: () => void;
}

const COULEUR_ROLE: Record<string, string> = { Repos: 'var(--repos)', Préparation: 'var(--preparation)', Tension: 'var(--tension)' };

/** Grille d'accords : placer, écouter, enchaîner, moduler. */
export function VueProgression({ ton, gamme, septiemes, progression, mesure, onProgression, onMesure, onChangerGamme }: Props) {
  const palette = useMemo(() => accordsAbsolus(ton, gamme, septiemes), [ton, gamme, septiemes]);
  const tonale = estTonale(gamme);
  const choisi = progression[mesure];
  const indexDansGamme = choisi ? palette.findIndex((a) => a.pcs.length === choisi.pcs.length && a.pcs.every((p) => choisi.pcs.some((q) => presque(p, q)))) : -1;
  const apres = indexDansGamme >= 0 ? suites(palette, indexDansGamme, tonale) : [];
  const mods = useMemo(() => modulations(ton, gamme), [ton, gamme]);

  const placerA = (index: number, a: AccordAbsolu) => {
    const p = progression.slice();
    while (p.length <= index) p.push(null);
    p[index] = a;
    jouerAccord(a.midis);
    onProgression(p, Math.min(index + 1, p.length - 1));
  };
  const placer = (a: AccordAbsolu) => placerA(mesure, a);
  const ajouterChemin = (chemin: AccordAbsolu[]) => {
    const p = progression.slice();
    let m = p.findIndex((x) => x === null);
    if (m < 0) m = p.length;
    chemin.forEach((a, i) => { p[m + i] = a; });
    for (let i = 0; i < p.length; i++) if (p[i] === undefined) p[i] = null;
    onProgression(p, Math.min(m + chemin.length, p.length - 1));
  };
  const pleines = progression.filter((x): x is AccordAbsolu => !!x);

  return (
    <div className="page">
      <section className="colonne-droite" style={{ flexBasis: 700 }}>
        <div className="carte">
          <div className="ligne-titre">
            <div style={{ flex: 1 }}>
              <h2>Progression en {titreGamme(ton, gamme)}</h2>
              <p className="aide" style={{ marginTop: 4 }}>Choisis une mesure, puis un accord dans la palette. La progression est gardée dans ce navigateur.</p>
            </div>
            <button className="bouton principal" disabled={!pleines.length} onClick={() => jouerAccords(pleines.map((a) => a.midis))}><Lecture />Écouter</button>
            <button className="bouton" onClick={() => onProgression([...progression, null, null, null, null])}>+ 4 mesures</button>
            <button className="bouton" disabled={!pleines.length} onClick={() => onProgression(Array(8).fill(null), 0)}>Tout effacer</button>
          </div>
          <div className="grille">
            {progression.map((a, i) => (
              <button key={i} className={`mesure${a ? ' pleine' : ''}`} aria-pressed={i === mesure} onClick={() => { onMesure(i); if (a) jouerAccord(a.midis); }}
                aria-label={`Mesure ${i + 1}${a ? ` : ${a.nom}` : ', vide'}`}>
                <span className="aide" style={{ fontSize: 11 }}>Mesure {i + 1}</span>
                {a ? <><span className="chiffre">{a.chiffre}</span><span style={{ fontSize: 13 }}>{a.nom}</span></> : <span className="aide">vide</span>}
              </button>
            ))}
          </div>
          {choisi && (
            <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
              <button className="bouton petit" onClick={() => { const p = progression.slice(); p[mesure] = null; onProgression(p); }}>Vider la mesure {mesure + 1}</button>
            </div>
          )}
        </div>

        <div className="carte">
          <div className="ligne-titre">
            <h2 style={{ flex: 1 }}>Palette : accords de {titreGamme(ton, gamme)}</h2>
            <button className="bouton petit" onClick={onChangerGamme}>Changer de gamme</button>
          </div>
          <div className="accords">
            {palette.map((a, k) => (
              <button key={k} className="accord" onClick={() => placer(a)} aria-label={`Placer ${a.nom} dans la mesure ${mesure + 1}`}>
                <span className="barre" style={{ background: a.role ? COULEUR_ROLE[a.role] : undefined }} />
                <span className="nom">{a.nom}</span>
                <span className="petit">{a.chiffre}</span>
                {a.role && <span className="petit" style={{ fontSize: 11 }}>{a.role}</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="carte">
          <h2>{choisi ? `Après ${choisi.nom} (mesure ${mesure + 1})` : 'Suites possibles'}</h2>
          <div className="pile" style={{ marginTop: 12 }}>
            {!choisi && <p className="aide" style={{ fontSize: 13 }}>Choisis une mesure qui contient un accord pour voir ce qui peut suivre.</p>}
            {choisi && indexDansGamme < 0 && <p className="aide" style={{ fontSize: 13 }}>Cet accord n’appartient pas à la gamme actuelle (il vient d’une autre tonalité).</p>}
            {apres.map(({ accord, raison }) => (
              <button key={accord.nom} className="suggestion" onClick={() => placerA(mesure + 1, accord)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <strong style={{ fontFamily: 'Fraunces, serif', fontSize: 20, width: 64, color: 'var(--accent)' }}>{accord.chiffre}</strong>
                <span style={{ color: 'var(--texte)', fontSize: 14, flex: 1 }}><strong>{accord.nom}</strong> : {raison}</span>
                <span className="aide">Placer en mesure {mesure + 2}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <aside className="colonne-gauche" style={{ flexBasis: 420 }}>
        <div className="etiquette">Moduler depuis {titreGamme(ton, gamme)}</div>
        {!tonale && <p className="aide" style={{ fontSize: 13 }}>Les modulations sont proposées pour le majeur et les mineurs.</p>}
        {mods.map((m) => (
          <div key={m.vers} className="carte" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
              <strong style={{ fontSize: 16, flex: 1 }}>{m.vers}</strong>
              <span style={{ fontSize: 12, color: 'var(--sable)' }}>{m.detail}</span>
            </div>
            <div className="aide" style={{ marginTop: 8 }}>Accords pivots (présents dans les deux tonalités)</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              {m.pivots.length ? m.pivots.map((p) => <span key={p.nom} className="pivot">{p.nom} : {p.ici} → {p.la}</span>) : <span className="aide">Aucun accord commun</span>}
            </div>
            {m.chemin.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 13, color: 'var(--clair)', flex: 1 }}>Exemple : {m.chemin.map((a) => a.nom).join(', ')}</span>
                <button className="bouton-icone" aria-label={`Écouter le chemin vers ${m.vers}`} onClick={() => jouerAccords(m.chemin.map((a) => a.midis))}><Lecture /></button>
                <button className="bouton petit" onClick={() => ajouterChemin(m.chemin)}>Ajouter à la grille</button>
              </div>
            )}
          </div>
        ))}
      </aside>
    </div>
  );
}
