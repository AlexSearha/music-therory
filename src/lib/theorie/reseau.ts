// Réseau des progressions : chaque accord est un nœud, chaque flèche une suite habituelle (résolution, couleur,
// parenté). Les relations sont des règles de théorie, calculées sur les hauteurs : rien n'est écrit à la main.
// Deux mises en page : une tonalité (ses accords, leurs dominantes et sensibles), ou les 12 tonalités ensemble.
import { mod12, transposer } from './moteur';
import {
  acc, armureTon, degre, diatoniques, nomAccord, nomTon, notesAccord, pcT, tonDe, type Accord, type Qualite, type Ton,
} from './harmonie';

export type Famille = 'majeur' | 'mineur' | 'dominante' | 'diminue' | 'augmente' | 'enrichi';
export type TypeRelation = 'dominante' | 'rompue' | 'diminue' | 'augmente' | 'tritonique' | 'preparation' | 'plagale' | 'parente' | 'emprunt';

export const RELATIONS: { id: TypeRelation; nom: string; aide: string; couleur: string; pointille?: boolean }[] = [
  { id: 'dominante', nom: 'Dominante → résolution', aide: 'V7 → I, et les dominantes secondaires vers chaque degré', couleur: '#e8c45a' },
  { id: 'rompue', nom: 'Cadence rompue', aide: 'La dominante promet la tonique et dévie (V7 → VI)', couleur: '#e8925a' },
  { id: 'diminue', nom: 'Septième diminuée', aide: 'La sensible monte d’un demi-ton', couleur: '#b78ce8' },
  { id: 'augmente', nom: 'Accord augmenté', aide: 'Passage chromatique, ou dominante à quinte haussée', couleur: '#7fcf8a' },
  { id: 'tritonique', nom: 'Substitution tritonique', aide: '♭II7 → I : la basse descend d’un demi-ton', couleur: '#e07aa8' },
  { id: 'preparation', nom: 'Préparation (ii → V)', aide: 'Le IIe degré prépare la dominante', couleur: '#7fb3e0' },
  { id: 'plagale', nom: 'Plagale', aide: 'IV → I et iv → I, la cadence « amen »', couleur: '#d9a577' },
  { id: 'parente', nom: 'Une seule note change', aide: 'Relatif, homonyme, médiante : la voix la plus proche', couleur: '#8e8a82', pointille: true },
  { id: 'emprunt', nom: 'Emprunts', aide: '♭VII → I, ♭VI → ♭VII : couleurs du mode voisin', couleur: '#c9b38f', pointille: true },
];
export const RELATIONS_PAR_DEFAUT: TypeRelation[] = ['dominante', 'rompue', 'diminue', 'augmente', 'tritonique', 'preparation', 'plagale'];
export const COULEUR_FAMILLE: Record<Famille, string> = {
  majeur: '#e46a5e', mineur: '#6fb7d6', dominante: '#e8c45a', diminue: '#b78ce8', augmente: '#7fcf8a', enrichi: '#e8a2c4',
};

export interface Noeud { id: string; a: Accord; nom: string; court: string; famille: Famille; x: number; y: number; role: string; rayon: number }
export interface Arete { de: string; vers: string; type: TypeRelation; libelle: string }
export interface Reseau { noeuds: Noeud[]; aretes: Arete[] }

const famille = (q: Qualite): Famille =>
  q === 'M' ? 'majeur' : q === 'm' ? 'mineur' : q === '7' ? 'dominante' : q === '°7' || q === 'dim' ? 'diminue' : q === 'aug' ? 'augmente' : 'enrichi';
const SUFFIXE_COURT: Partial<Record<Qualite, string>> = { M: '', m: 'm', '7': '7', '°7': '°7', dim: '°', aug: '+', maj7: 'maj7', m7: 'm7', 'ø7': 'ø7' };
const nomCourt = (a: Accord) => nomAccord({ ...a, q: 'M', basse: 0 }) + (SUFFIXE_COURT[a.q] ?? '');
export const idAccord = (a: Accord) => `${a.fond.l}.${a.fond.a}.${a.q}`;
const racine = (a: Accord) => pcT(a.fond);
const est = (a: Accord, ...q: Qualite[]) => q.includes(a.q);
const triadeMajeure = (a: Accord) => est(a, 'M', 'maj7');
const triadeMineure = (a: Accord) => est(a, 'm', 'm7');
const intervalle = (a: Accord, b: Accord) => mod12(racine(b) - racine(a));

/** Relations de `a` vers `b` (règles de l'harmonie tonale, sur les classes de hauteur). */
function relations(a: Accord, b: Accord): { type: TypeRelation; libelle: string }[] {
  const r: { type: TypeRelation; libelle: string }[] = [];
  const i = intervalle(a, b), cible = triadeMajeure(b) || triadeMineure(b);
  if (est(a, '7')) {
    if (i === 5 && cible) r.push({ type: 'dominante', libelle: 'La dominante se résout une quinte plus bas' });
    if (i === 5 && est(b, '7')) r.push({ type: 'dominante', libelle: 'Enchaînement de dominantes (cycle des quintes)' });
    if (i === 2 && triadeMineure(b)) r.push({ type: 'rompue', libelle: 'Cadence rompue : V7 → vi' });
    if (i === 1 && triadeMajeure(b)) r.push({ type: 'rompue', libelle: 'Cadence rompue vers ♭VI : plus sombre, emprunt au mineur' });
    if (i === 11 && cible) r.push({ type: 'tritonique', libelle: 'Substitution tritonique : la basse descend d’un demi-ton' });
  }
  if (est(a, '°7', 'dim') && i === 1 && cible) r.push({ type: 'diminue', libelle: 'La sensible (fondamentale du °7) monte d’un demi-ton' });
  if (est(a, 'aug')) {
    if (i === 5 && cible) r.push({ type: 'augmente', libelle: 'Dominante à quinte haussée : la quinte monte vers la tierce' });
    if (i === 9 && triadeMineure(b)) r.push({ type: 'augmente', libelle: 'La quinte haussée monte vers la fondamentale du relatif' });
  }
  if (est(b, 'aug') && i === 0 && est(a, 'M', 'maj7')) r.push({ type: 'augmente', libelle: 'Passage chromatique : la quinte monte d’un demi-ton' });
  if (est(a, 'm', 'm7', 'ø7', 'dim') && est(b, '7') && i === 5) r.push({ type: 'preparation', libelle: 'ii → V : le IIe degré prépare la dominante' });
  if (est(a, 'M') && est(b, 'm') || est(a, 'm') && est(b, 'M')) {
    const [M, m] = est(a, 'M') ? [a, b] : [b, a];
    const d = mod12(racine(m) - racine(M));
    if (d === 9) r.push({ type: 'parente', libelle: 'Relatif : une seule note change (R)' });
    if (d === 0) r.push({ type: 'parente', libelle: 'Homonyme : la tierce change (P)' });
    if (d === 4) r.push({ type: 'parente', libelle: 'Médiante : une seule note change (L)' });
  }
  return r;
}

function aretes(noeuds: Noeud[], extra: Arete[] = []): Arete[] {
  const res: Arete[] = [];
  for (const x of noeuds) for (const y of noeuds) {
    if (x === y) continue;
    for (const rel of relations(x.a, y.a)) {
      if (rel.type === 'parente' && x.id > y.id) continue; // relation symétrique : une seule flèche (double)
      res.push({ de: x.id, vers: y.id, ...rel });
    }
  }
  return [...res, ...extra.filter((e) => noeuds.some((n) => n.id === e.de) && noeuds.some((n) => n.id === e.vers))];
}

const polaire = (r: number, deg: number): [number, number] => {
  const t = (deg * Math.PI) / 180;
  return [500 + r * Math.cos(t), 500 + r * Math.sin(t)];
};

function noeud(a: Accord, r: number, angle: number, role: string, rayon = 34): Noeud {
  const [x, y] = polaire(r, angle);
  return { id: idAccord(a), a, nom: nomAccord(a), court: nomCourt(a), famille: famille(a.q), x, y, role, rayon };
}

const quinteAuDessus = (a: Accord) => transposer(a.fond, 4, 7);
const sensible = (a: Accord) => transposer(a.fond, 6, 11);
const ROMAINS_MAJ = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
const ROMAINS_MIN = ['i', 'ii°', 'III', 'iv', 'V', 'VI', 'vii°'];

/** Version enrichie (accord de septième) d'un degré de la tonalité. */
function enrichir(a: Accord, k: number, ton: Ton): Accord {
  if (k === 4) return acc(a.fond, '7');
  if (a.q === 'M') return acc(a.fond, 'maj7');
  if (a.q === 'm') return acc(a.fond, 'm7');
  if (a.q === 'dim') return acc(a.fond, ton.mode === 'mineur' && k === 6 ? '°7' : 'ø7');
  return a;
}

/** Le réseau d'une tonalité : ses degrés en couronne (ordre des quintes), leurs dominantes et sensibles vers l'intérieur. */
export function reseauTon(ton: Ton, enrichis: boolean): Reseau {
  const D = diatoniques(ton);
  const rom = ton.mode === 'majeur' ? ROMAINS_MAJ : ROMAINS_MIN;
  const ordre = [3, 0, 4, 1, 5, 2, 6]; // IV I V ii vi iii vii, comme sur le cycle des quintes
  const pas = 360 / ordre.length;
  const noeuds: Noeud[] = [];
  const ajouter = (n: Noeud) => { if (!noeuds.some((x) => x.id === n.id)) noeuds.push(n); };
  ordre.forEach((k, j) => {
    const angle = -90 + (j - 1) * pas;
    const a = enrichis ? enrichir(D[k], k, ton) : D[k];
    ajouter(noeud(a, 400, angle, `${rom[k]} · degré de ${nomTon(ton).toLowerCase()}`, 38));
    if (D[k].q === 'dim') return; // pas de dominante vers un accord diminué
    const V7 = acc(quinteAuDessus(D[k]), '7');
    const sens = acc(sensible(D[k]), '°7');
    const deDe = k === 0 ? 'Dominante (V7)' : `Dominante secondaire : V7 de ${rom[k]}`;
    ajouter(noeud(V7, 265, angle, deDe));
    ajouter(noeud(sens, 140, angle + (j % 2 ? 9 : -9), k === 0 ? 'Septième diminuée de la sensible (vii°7)' : `Sensible de ${rom[k]} : vii°7 de ${rom[k]}`, 30));
  });
  const I = D[0], angleI = -90;
  ajouter(noeud(acc(transposer(I.fond, 1, 1), '7'), 300, angleI + 22, 'Substitution tritonique : ♭II7', 30));
  ajouter(noeud(acc(quinteAuDessus(I), 'aug'), 300, angleI - 22, 'Dominante augmentée : V+', 30));
  if (ton.mode === 'majeur') {
    ajouter(noeud(acc(I.fond, 'aug'), 200, angleI - 40, 'I+ : passage vers IV ou vi', 28));
    ajouter(noeud(acc(degre(ton, 3), 'm'), 480, -90 - 2 * pas + 14, 'iv : emprunt au mineur', 30));
    ajouter(noeud(acc(degre(ton, 6, -1), 'M'), 480, -90 - pas - 16, '♭VII : emprunt (mixolydien)', 30));
    ajouter(noeud(acc(degre(ton, 5, -1), 'M'), 480, -90 - 2 * pas - 14, '♭VI : emprunt au mineur', 30));
  } else {
    ajouter(noeud(acc(degre(ton, 3), 'M'), 480, -90 - 2 * pas + 14, 'IV : emprunt (dorien)', 30));
    ajouter(noeud(acc(ton.t, 'M'), 480, -90 + 16, 'I : tierce picarde', 30));
    ajouter(noeud(acc(degre(ton, 1, -1), 'M'), 480, -90 - pas - 16, '♭II : napolitaine', 30));
  }
  const bVII = acc(degre(ton, 6, ton.mode === 'majeur' ? -1 : 0), 'M'), bVI = acc(degre(ton, 5, ton.mode === 'majeur' ? -1 : 0), 'M');
  const extra: Arete[] = [
    { de: idAccord(bVII), vers: idAccord(D[0]), type: 'emprunt', libelle: '♭VII → I : la cadence « mixolydienne »' },
    { de: idAccord(bVI), vers: idAccord(bVII), type: 'emprunt', libelle: '♭VI → ♭VII → I : la montée héroïque' },
  ];
  // plagale : seulement vers la tonique (sinon chaque quinte montante passerait pour un IV → I)
  const IV = D[3], iv = acc(degre(ton, 3), 'm'), IVmaj = acc(degre(ton, 3), 'M');
  for (const x of ton.mode === 'majeur' ? [IV, iv] : [iv, IVmaj]) {
    const nom = x.q === 'm' ? 'Plagale mineure : iv → I' : 'Plagale : IV → I';
    extra.push({ de: idAccord(x), vers: idAccord(D[0]), type: 'plagale', libelle: nom });
    if (ton.mode === 'mineur') extra.push({ de: idAccord(x), vers: idAccord(acc(ton.t, 'M')), type: 'plagale', libelle: `${nom.replace('I', 'I picarde')}` });
  }
  if (enrichis) {
    const I7 = enrichir(D[0], 0, ton), IV7 = enrichir(IV, 3, ton);
    extra.push(...extra.map((e) => ({ ...e, de: e.de === idAccord(IV) ? idAccord(IV7) : e.de, vers: e.vers === idAccord(D[0]) ? idAccord(I7) : e.vers })));
  }
  return { noeuds, aretes: aretes(noeuds, extra) };
}

/** Les 12 tonalités ensemble : majeurs et relatifs en couronne, dominantes, septièmes diminuées et augmentés vers le centre. */
export function reseauComplet(): Reseau {
  const noeuds: Noeud[] = [];
  for (let i = 0; i < 12; i++) {
    const pc = mod12(i * 7), M = tonDe(pc, 'majeur'), rel = tonDe(pc + 9, 'mineur');
    const angle = -90 + i * 30;
    const I = acc(M.t, 'M');
    noeuds.push(noeud(I, 440, angle - 6, `Tonique de ${nomTon(M).toLowerCase()}`, 22));
    noeuds.push(noeud(acc(rel.t, 'm'), 440, angle + 8, `Tonique de ${nomTon(rel).toLowerCase()} (relatif de ${nomTon(M).toLowerCase()})`, 22));
    noeuds.push(noeud(acc(quinteAuDessus(I), '7'), 330, angle + 1, `Dominante de ${nomTon(M).toLowerCase()} (V7)`, 21));
    noeuds.push(noeud(acc(sensible(I), '°7'), 220, angle + 1, `Sensible de ${nomTon(M).toLowerCase()} (vii°7)`, 20));
    noeuds.push(noeud(acc(quinteAuDessus(I), 'aug'), 120, angle + 1, `Dominante augmentée de ${nomTon(M).toLowerCase()} (V+)`, 18));
  }
  // une même étiquette peut revenir (ex. les augmentés enharmoniques gardent leur orthographe) : identifiants uniques
  const vus = new Set<string>();
  const uniques = noeuds.filter((n) => (vus.has(n.id) ? false : (vus.add(n.id), true)));
  return { noeuds: uniques, aretes: aretes(uniques) };
}

/** Ce qu'on peut dire d'un accord : notes, et place dans la tonalité armée la plus proche. */
export const notesDe = (n: Noeud) => notesAccord(n.a);
export const armureDe = (ton: Ton) => armureTon(ton);
