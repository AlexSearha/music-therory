import { useEffect, useMemo, useRef, useState } from 'react';
import { chiffrer, nomAccord, notesAccord, type Accord, type Ton } from '@/lib/theorie/harmonie';
import {
  COULEUR_FAMILLE, RELATIONS, idAccord, reseauComplet, reseauTon, type Arete, type Noeud, type TypeRelation,
} from '@/lib/theorie/reseau';
import { arreter, jouerAccords } from '@/lib/audio';
import type { EtatReseau } from '@/lib/etat';
import { Lecture } from '../Icones';
import { SelecteurTon, exporterAccords, midisDe, voicer } from './Communs';

interface Props {
  r: EtatReseau;
  onReseau: (m: Partial<EtatReseau>) => void;
  onGarder: (titre: string, detail: string, accords: { nom: string; midis: number[] }[]) => void;
  onProgression: (accords: { nom: string; chiffre: string; pcs: number[]; midis: number[] }[]) => void;
}
const DUREE = 1.1;
const COULEUR_REL = Object.fromEntries(RELATIONS.map((x) => [x.id, x.couleur])) as Record<TypeRelation, string>;
const NOM_REL = Object.fromEntries(RELATIONS.map((x) => [x.id, x.nom])) as Record<TypeRelation, string>;
const VUE_DEFAUT = { x: -20, y: -20, w: 1040 };

/** Les accords reliés par leurs suites habituelles : explorer, composer un chemin, l'écouter s'allumer. */
export function VueReseau({ r, onReseau, onGarder, onProgression }: Props) {
  const reseau = useMemo(() => (r.vue === 'ton' ? reseauTon(r.ton, r.enrichis) : reseauComplet()), [r.vue, r.ton, r.enrichis]);
  const parId = useMemo(() => new Map(reseau.noeuds.map((n) => [n.id, n])), [reseau]);
  const chemin = useMemo(() => r.chemin.filter((a) => parId.has(idAccord(a))), [r.chemin, parId]);
  const [lumiere, setLumiere] = useState<number | null>(null);
  const [vue, setVue] = useState(VUE_DEFAUT);
  const minuteurs = useRef<number[]>([]);
  const cadre = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => () => { minuteurs.current.forEach(clearTimeout); }, []);

  const focus: Noeud | undefined = lumiere !== null ? parId.get(idAccord(chemin[lumiere]))
    : r.mode === 'chemin' && chemin.length ? parId.get(idAccord(chemin[chemin.length - 1]))
      : r.choisi ? parId.get(r.choisi) : undefined;
  const visibles = reseau.aretes.filter((e) => r.filtres.includes(e.type));
  const sortantes = focus ? reseau.aretes.filter((e) => e.de === focus.id) : [];
  const entrantes = focus ? reseau.aretes.filter((e) => e.vers === focus.id) : [];
  const suivants = new Set(sortantes.filter((e) => r.filtres.includes(e.type)).map((e) => e.vers));
  const ids = chemin.map(idAccord);
  const pairesChemin = new Set(ids.slice(1).map((v, i) => `${ids[i]}>${v}`));

  const jouer = (accords: Accord[]) => jouerAccords(midisDe(voicer(accords)), DUREE);
  const cliquer = (n: Noeud) => {
    if (r.mode === 'chemin') {
      const prec = chemin[chemin.length - 1];
      jouer(prec ? [prec, n.a] : [n.a]);
      onReseau({ chemin: [...chemin, n.a].slice(-16), choisi: n.id });
    } else {
      jouer(focus && focus.id !== n.id && sortantes.some((e) => e.vers === n.id) ? [focus.a, n.a] : [n.a]);
      onReseau({ choisi: n.id });
    }
  };
  const lireChemin = () => {
    if (!chemin.length) return;
    minuteurs.current.forEach(clearTimeout);
    jouer(chemin);
    minuteurs.current = chemin.map((_, i) => window.setTimeout(() => setLumiere(i), i * DUREE * 1000 + 50));
    minuteurs.current.push(window.setTimeout(() => setLumiere(null), chemin.length * DUREE * 1000 + 400));
  };
  const stop = () => { minuteurs.current.forEach(clearTimeout); setLumiere(null); arreter(); };
  const versProgression = () => {
    const m = midisDe(voicer(chemin));
    onProgression(chemin.map((a, i) => ({ nom: nomAccord(a), chiffre: r.vue === 'ton' ? chiffrer(a, r.ton) : '', pcs: [...new Set(m[i].map((x) => x % 12))], midis: m[i] })));
  };
  const titreChemin = chemin.map(nomAccord).join(' → ');

  // zoom à la molette (autour du pointeur) et déplacement en glissant le fond
  const glisse = useRef<{ x: number; y: number; vue: typeof vue; bouge: boolean } | null>(null);
  const echelle = () => vue.w / (svg.current?.getBoundingClientRect().width || 1000);
  const zoomer = (f: number, cx = vue.x + vue.w / 2, cy = vue.y + vue.w / 2) => {
    const w = Math.max(220, Math.min(1400, vue.w * f));
    setVue({ x: cx - ((cx - vue.x) * w) / vue.w, y: cy - ((cy - vue.y) * w) / vue.w, w });
  };
  useEffect(() => {
    const el = svg.current; if (!el) return;
    const roue = (e: WheelEvent) => {
      e.preventDefault();
      const b = el.getBoundingClientRect(), k = vue.w / b.width;
      zoomer(e.deltaY > 0 ? 1.12 : 1 / 1.12, vue.x + (e.clientX - b.left) * k, vue.y + (e.clientY - b.top) * k);
    };
    el.addEventListener('wheel', roue, { passive: false });
    return () => el.removeEventListener('wheel', roue);
  });

  const pleinEcran = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void cadre.current?.requestFullscreen?.();
  };

  const fleche = (e: Arete, etat: 'fort' | 'moyen' | 'faible' | 'chemin') => {
    const a = parId.get(e.de)!, b = parId.get(e.vers)!;
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
    const ux = dx / L, uy = dy / L;
    const courbe = (e.de < e.vers ? 1 : -1) * Math.min(60, L * 0.12);
    const x0 = a.x + ux * a.rayon, y0 = a.y + uy * a.rayon, x1 = b.x - ux * (b.rayon + 4), y1 = b.y - uy * (b.rayon + 4);
    const cx = (x0 + x1) / 2 - uy * courbe, cy = (y0 + y1) / 2 + ux * courbe;
    const rel = RELATIONS.find((x) => x.id === e.type)!;
    const couleur = etat === 'chemin' ? 'var(--accent)' : rel.couleur;
    const op = { fort: 1, moyen: 0.45, faible: r.vue === 'ton' ? 0.16 : 0.07, chemin: 1 }[etat];
    return (
      <g key={`${e.de}>${e.vers}>${e.type}`} opacity={op}><path d={`M${x0.toFixed(1)} ${y0.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`}
        fill="none" stroke={couleur} strokeWidth={etat === 'chemin' ? 5 : etat === 'fort' ? 2.6 : 1.4}
        strokeDasharray={rel.pointille ? '5 6' : undefined} markerEnd={e.type === 'parente' ? undefined : `url(#pointe-${etat === 'chemin' ? 'chemin' : e.type})`}
        className={etat === 'chemin' ? 'trait-chemin' : undefined}>
        <title>{`${a.nom} → ${b.nom} · ${e.libelle}`}</title>
      </path></g>
    );
  };

  const etatArete = (e: Arete): 'fort' | 'moyen' | 'faible' | 'chemin' => {
    if (pairesChemin.has(`${e.de}>${e.vers}`) && (r.mode === 'chemin' || lumiere !== null)) return 'chemin';
    if (!focus) return 'moyen';
    if (e.de === focus.id) return 'fort';
    if (e.vers === focus.id) return 'moyen';
    return 'faible';
  };
  const ordre = (e: Arete) => ({ faible: 0, moyen: 1, fort: 2, chemin: 3 }[etatArete(e)]);
  // les flèches du chemin, même hors des filtres (le chemin peut emprunter n'importe quelle relation… ou aucune)
  const fleches = [...visibles, ...reseau.aretes.filter((e) => !r.filtres.includes(e.type) && pairesChemin.has(`${e.de}>${e.vers}`))]
    .sort((x, y) => ordre(x) - ordre(y));
  const sautsLibres = ids.slice(1).map((v, i) => [ids[i], v]).filter(([d, v]) => !reseau.aretes.some((e) => e.de === d && e.vers === v));

  return (
    <div className="page reseau-page">
      <main className="colonne-droite reseau-principal">
        <div className="ligne-titre" style={{ alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 className="titre-serif" style={{ margin: 0, fontSize: 26 }}>Réseau des accords</h1>
            <p className="aide" style={{ fontSize: 14, marginTop: 4 }}>
              {r.mode === 'chemin' ? 'Clique des accords à la suite : les flèches allumées montrent où l’accord peut aller.' : 'Clique un accord pour l’écouter et voir où il mène. Molette : zoom, glisser : déplacer.'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div className="segment">
              <button aria-pressed={r.vue === 'ton'} onClick={() => { setVue(VUE_DEFAUT); onReseau({ vue: 'ton', choisi: null }); }}>Une tonalité</button>
              <button aria-pressed={r.vue === 'tout'} onClick={() => { setVue(VUE_DEFAUT); onReseau({ vue: 'tout', choisi: null }); }}>Les 12 tonalités</button>
            </div>
            {r.vue === 'ton' && <SelecteurTon libelle="Tonalité" ton={r.ton} onChoisir={(t: Ton) => onReseau({ ton: t, choisi: null, chemin: [] })} />}
            <div className="segment">
              <button aria-pressed={r.mode === 'explorer'} onClick={() => onReseau({ mode: 'explorer' })}>Explorer</button>
              <button aria-pressed={r.mode === 'chemin'} onClick={() => onReseau({ mode: 'chemin' })}>Composer un chemin</button>
            </div>
          </div>
        </div>

        <div className="filtres-reseau">
          {RELATIONS.map((x) => (
            <button key={x.id} className="filtre-rel" aria-pressed={r.filtres.includes(x.id)} title={x.aide}
              onClick={() => onReseau({ filtres: r.filtres.includes(x.id) ? r.filtres.filter((f) => f !== x.id) : [...r.filtres, x.id] })}>
              <span className="trait" style={{ background: x.couleur, ...(x.pointille ? { backgroundImage: `repeating-linear-gradient(90deg, ${x.couleur} 0 4px, transparent 4px 7px)`, backgroundColor: 'transparent' } : {}) }} />{x.nom}
            </button>
          ))}
          {r.vue === 'ton' && (
            <label className="filtre-rel case-enrichis" title="Accords de septième : maj7, m7, ø7, °7">
              <input type="checkbox" checked={r.enrichis} onChange={() => onReseau({ enrichis: !r.enrichis, chemin: [], choisi: null })} /> Accords enrichis (7e)
            </label>
          )}
        </div>

        <div className="reseau-cadre" ref={cadre}>
          <svg ref={svg} className="graphe-reseau" viewBox={`${vue.x} ${vue.y} ${vue.w} ${vue.w}`} role="img" aria-label="Réseau des accords"
            onPointerDown={(e) => { if ((e.target as Element).closest('.noeud')) return; glisse.current = { x: e.clientX, y: e.clientY, vue, bouge: false }; svg.current?.setPointerCapture?.(e.pointerId); }}
            onPointerMove={(e) => {
              const g = glisse.current; if (!g) return;
              const k = echelle(), dx = (e.clientX - g.x) * k, dy = (e.clientY - g.y) * k;
              if (Math.abs(dx) + Math.abs(dy) > 3) g.bouge = true;
              setVue({ ...g.vue, x: g.vue.x - dx, y: g.vue.y - dy });
            }}
            onPointerUp={() => { const g = glisse.current; glisse.current = null; if (g && !g.bouge && r.mode === 'explorer') onReseau({ choisi: null }); }}>
            <defs>
              {[...RELATIONS.map((x) => [x.id, x.couleur]), ['chemin', 'var(--accent)']].map(([id, c]) => (
                <marker key={id} id={`pointe-${id}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M0 0 L10 5 L0 10 z" fill={c} />
                </marker>
              ))}
              <filter id="halo" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" /></filter>
            </defs>
            {r.vue === 'ton' && <circle cx="500" cy="500" r="400" fill="none" stroke="var(--bord)" strokeDasharray="2 8" />}
            <g>{fleches.map((e) => fleche(e, etatArete(e)))}</g>
            <g>
              {reseau.noeuds.map((n) => {
                const places = ids.flatMap((x, i) => (x === n.id ? [i + 1] : [])), enChemin = places.length ? places[0] - 1 : -1, allume = focus?.id === n.id, suivant = suivants.has(n.id);
                const eteint = focus && !allume && !suivant && enChemin < 0 && !entrantes.some((e) => e.de === n.id);
                const c = COULEUR_FAMILLE[n.famille];
                return (
                  <g key={n.id} className={`noeud${suivant && r.mode === 'chemin' ? ' propose' : ''}`} transform={`translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})`}
                    opacity={eteint ? 0.32 : 1} onClick={() => cliquer(n)} style={{ cursor: 'pointer' }}>
                    <title>{`${n.nom} · ${n.role}`}</title>
                    {allume && <circle r={n.rayon + 6} fill={c} opacity="0.45" filter="url(#halo)" />}
                    <circle r={n.rayon} fill={allume ? c : 'var(--panneau)'} fillOpacity={allume ? 0.28 : 1} stroke={c} strokeWidth={allume ? 3.5 : 2.2} />
                    <text textAnchor="middle" dominantBaseline="central" fill={c} fontSize={Math.max(11, n.rayon * (n.court.length > 4 ? 0.5 : 0.62))} fontWeight="600">{n.court}</text>
                    {enChemin >= 0 && (r.mode === 'chemin' || lumiere !== null) && (
                      <g transform={`translate(${n.rayon * 0.72} ${-n.rayon * 0.72})`}>
                        <rect x={-10} y={-10} width={places.join('·').length * 6.5 + 13} height="20" rx="10" fill="var(--accent)" /><text x={places.join('·').length * 3.25 - 3.5} textAnchor="middle" dominantBaseline="central" fontSize="11" fontWeight="700" fill="var(--sur-accent)">{places.join('·')}</text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>
          <div className="commandes-graphe">
            <button className="bouton petit" onClick={() => zoomer(1 / 1.25)} title="Zoomer">+</button>
            <button className="bouton petit" onClick={() => zoomer(1.25)} title="Dézoomer">−</button>
            <button className="bouton petit" onClick={() => setVue(VUE_DEFAUT)} title="Tout voir">Tout voir</button>
            <button className="bouton petit" onClick={pleinEcran} title="Plein écran, pour filmer l’écran">Plein écran</button>
          </div>
          {(r.mode === 'chemin' || chemin.length > 0) && (
            <div className="barre-chemin">
              <div className="puces-chemin">
                {chemin.length ? chemin.map((a, i) => (
                  <span key={i} className={`puce-chemin${lumiere === i ? ' allumee' : ''}`}>
                    {nomAccord(a)}{r.vue === 'ton' && <small>{chiffrer(a, r.ton)}</small>}
                  </span>
                )) : <span className="aide">Ton chemin s’affichera ici.</span>}
              </div>
              <div className="actions-chemin">
                {lumiere === null
                  ? <button className="bouton principal petit" disabled={!chemin.length} onClick={lireChemin}><Lecture />Écouter le chemin</button>
                  : <button className="bouton principal petit" onClick={stop}>Arrêter</button>}
                <button className="bouton petit" disabled={!chemin.length} onClick={() => onReseau({ chemin: chemin.slice(0, -1) })}>Retirer le dernier</button>
                <button className="bouton petit" disabled={!chemin.length} onClick={() => onReseau({ chemin: [] })}>Effacer</button>
              </div>
            </div>
          )}
        </div>
        {sautsLibres.length > 0 && (
          <p className="aide">Saut libre (sans flèche) : {sautsLibres.map(([d, v]) => `${parId.get(d)!.nom} → ${parId.get(v)!.nom}`).join(', ')}. Ce n’est pas interdit : c’est juste moins attendu.</p>
        )}
      </main>

      <aside className="carte detail-reseau">
        {focus ? (
          <>
            <span className="etiquette" style={{ color: COULEUR_FAMILLE[focus.famille] }}>{focus.role}</span>
            <h2 className="titre-serif" style={{ fontSize: 30, margin: 0 }}>{focus.nom}</h2>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{notesAccord(focus.a).map((x, i) => <span key={i} className="note-ronde">{x}</span>)}</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="bouton principal petit" onClick={() => jouer([focus.a])}><Lecture />Écouter</button>
              {r.mode === 'explorer' && <button className="bouton petit" onClick={() => onReseau({ chemin: [...chemin, focus.a].slice(-16), mode: 'chemin' })}>Commencer un chemin ici</button>}
            </div>
            <div className="encart" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="etiquette">Où il peut aller</span>
              {sortantes.length ? sortantes.map((e) => {
                const b = parId.get(e.vers)!;
                return (
                  <button key={e.vers + e.type} className="suite-reseau" onClick={() => (r.mode === 'chemin' ? cliquer(b) : (jouer([focus.a, b.a]), onReseau({ choisi: b.id })))}
                    title={r.mode === 'chemin' ? 'Ajouter au chemin' : 'Écouter l’enchaînement'}>
                    <span className="point" style={{ background: COULEUR_REL[e.type] }} />
                    <strong>{focus.court} → {b.court}</strong>
                    <span className="aide">{e.libelle}{!r.filtres.includes(e.type) ? ' (relation masquée)' : ''}</span>
                  </button>
                );
              }) : <span className="aide">Aucune flèche ne part de cet accord ici.</span>}
            </div>
            {entrantes.length > 0 && (
              <div className="encart" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span className="etiquette">D’où il peut venir</span>
                {entrantes.map((e) => {
                  const a = parId.get(e.de)!;
                  return (
                    <button key={e.de + e.type} className="suite-reseau" onClick={() => jouer([a.a, focus.a])} title="Écouter l’enchaînement">
                      <span className="point" style={{ background: COULEUR_REL[e.type] }} /><strong>{a.court} → {focus.court}</strong><span className="aide">{NOM_REL[e.type]}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          <>
            <h2 className="titre-serif" style={{ fontSize: 24, margin: 0 }}>Lire le réseau</h2>
            <p className="aide" style={{ fontSize: 14 }}>Chaque cercle est un accord, chaque flèche une suite habituelle. Ce sont des tendances, pas des règles : la musique de film en sort souvent exprès.</p>
            <div className="legende-reseau">
              {([['majeur', 'Majeur'], ['mineur', 'Mineur'], ['dominante', 'Septième de dominante'], ['diminue', 'Diminué'], ['augmente', 'Augmenté'], ['enrichi', 'Septièmes (maj7, m7, ø7)']] as const).map(([f, nom]) => (
                <span key={f}><span className="rond" style={{ borderColor: COULEUR_FAMILLE[f] }} />{nom}</span>
              ))}
            </div>
            <p className="aide">{r.vue === 'ton'
              ? 'Couronne : les degrés de la tonalité, rangés comme sur le cycle des quintes. Vers l’intérieur : la dominante de chacun, puis sa septième diminuée. Autour : emprunts, substitution tritonique, augmentés.'
              : 'Couronne : chaque tonalité majeure et son relatif mineur. Vers le centre : leurs dominantes, septièmes diminuées et augmentés. Active une seule famille de flèches pour y voir clair.'}</p>
          </>
        )}
        {chemin.length > 0 && (
          <div className="encart" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span className="etiquette">Le chemin</span>
            <span style={{ fontWeight: 600, color: 'var(--accent-clair)' }}>{titreChemin}</span>
            <button className="bouton secondaire petit" onClick={versProgression}>Mettre dans Progression</button>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="bouton petit" onClick={() => onGarder(`Chemin : ${titreChemin}`, `Réseau · ${r.vue === 'ton' ? r.ton && `${nomAccord({ fond: r.ton.t, q: r.ton.mode === 'majeur' ? 'M' : 'm' })}` : '12 tonalités'}`, chemin.map((a, i) => ({ nom: nomAccord(a), midis: midisDe(voicer(chemin))[i] })))}>Garder dans le carnet</button>
              <button className="bouton petit" onClick={() => exporterAccords(`Chemin ${titreChemin}`, midisDe(voicer(chemin)))}>Exporter en MIDI</button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
