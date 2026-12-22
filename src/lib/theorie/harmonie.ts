// Harmonie tonale : accords épelés, chiffrage, modulations, conduite des voix, palette de couleurs,
// reconnaissance d'un accord joué et de la tonalité. Tout est calculé : rien n'est écrit à la main par tonalité.
import { NomNote, PC, mod12, nomNote, transposer, type Tonique } from './moteur';

export type Mode = 'majeur' | 'mineur';
export interface Ton { t: Tonique; mode: Mode }
export type Qualite = 'M' | 'm' | 'dim' | 'aug' | '7' | 'maj7' | 'm7' | 'ø7' | '°7' | 'all6' | 'sus4' | 'sus2';
/** Accord épelé : fondamentale, qualité, membre à la basse (0 = fondamentale, 1 = tierce…). */
export interface Accord { fond: Tonique; q: Qualite; basse?: number }

// [pas de lettre, demi-tons] depuis la fondamentale
const INTERVALLES: Record<Qualite, [number, number][]> = {
  M: [[0, 0], [2, 4], [4, 7]], m: [[0, 0], [2, 3], [4, 7]], dim: [[0, 0], [2, 3], [4, 6]], aug: [[0, 0], [2, 4], [4, 8]],
  '7': [[0, 0], [2, 4], [4, 7], [6, 10]], maj7: [[0, 0], [2, 4], [4, 7], [6, 11]], m7: [[0, 0], [2, 3], [4, 7], [6, 10]],
  'ø7': [[0, 0], [2, 3], [4, 6], [6, 10]], '°7': [[0, 0], [2, 3], [4, 6], [6, 9]],
  all6: [[0, 0], [2, 4], [4, 7], [5, 10]], sus4: [[0, 0], [3, 5], [4, 7]], sus2: [[0, 0], [1, 2], [4, 7]],
};
const SUFFIXE: Record<Qualite, string> = { M: '', m: ' m', dim: '°', aug: '+', '7': '7', maj7: ' maj7', m7: ' m7', 'ø7': 'ø7', '°7': '°7', all6: '', sus4: ' sus4', sus2: ' sus2' };
const SEPTIEMES: Qualite[] = ['7', 'maj7', 'm7', 'ø7', '°7', 'all6'];
const mod7 = (x: number) => ((x % 7) + 7) % 7;
export const pcT = (t: Tonique) => mod12(PC[t.l] + t.a);
const memeT = (a: Tonique, b: Tonique) => a.l === b.l && a.a === b.a;

export const acc = (fond: Tonique, q: Qualite, basse = 0): Accord => ({ fond, q, basse });
export const membres = (a: Accord): Tonique[] => INTERVALLES[a.q].map(([l, s]) => transposer(a.fond, l, s));
export const pcsAccord = (a: Accord) => membres(a).map(pcT);
export const cle = (a: Accord) => [...new Set(pcsAccord(a))].sort((x, y) => x - y).join(',');
export const memesTouches = (a: Accord, b: Accord) => cle(a) === cle(b);
export const memeAccord = (a: Accord, b: Accord) => memeT(a.fond, b.fond) && a.q === b.q;

export function nomAccord(a: Accord): string {
  const m = membres(a);
  if (a.q === 'all6') return `Sixte all. (${nomNote(a.fond)})`;
  return NomNote(a.fond) + SUFFIXE[a.q] + (a.basse ? `/${nomNote(m[a.basse])}` : '');
}
export const notesAccord = (a: Accord) => membres(a).map(nomNote);

// ---------------------------------------------------------------- tonalités
const ECHELLE: Record<Mode, number[]> = { majeur: [0, 2, 4, 5, 7, 9, 11], mineur: [0, 2, 3, 5, 7, 8, 10] };
/** Degré k (0 = tonique) de la tonalité, avec une altération éventuelle. */
export const degre = (ton: Ton, k: number, alt = 0): Tonique => transposer(ton.t, k, ECHELLE[ton.mode][k] + alt);
export const nomTon = (ton: Ton) => `${NomNote(ton.t)} ${ton.mode}`;
export const nomTonCourt = (ton: Ton) => `${nomNote(ton.t)}${ton.mode === 'mineur' ? ' m' : ''}`;
export const memeTon = (a: Ton, b: Ton) => memeT(a.t, b.t) && a.mode === b.mode;
const NOM_TON_MAJ: Tonique[] = [[0, 0], [1, -1], [1, 0], [2, -1], [2, 0], [3, 0], [3, 1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]].map(([l, a]) => ({ l, a }));
const NOM_TON_MIN: Tonique[] = [[0, 0], [0, 1], [1, 0], [2, -1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [6, -1], [6, 0]].map(([l, a]) => ({ l, a }));
/** Tonalité par classe de hauteur, avec l'orthographe usuelle (fa♯ mineur, mi♭ majeur…). */
export const tonDe = (pc: number, mode: Mode): Ton => ({ t: (mode === 'majeur' ? NOM_TON_MAJ : NOM_TON_MIN)[mod12(pc)], mode });
export const TOUS_LES_TONS: Ton[] = (['majeur', 'mineur'] as Mode[]).flatMap((m) => Array.from({ length: 12 }, (_, i) => tonDe(i, m)));

/** Position sur le cycle des quintes (nombre de dièses, négatif pour les bémols) de l'armure. */
export function armureTon(ton: Ton): number {
  const QUINTES = [0, 2, 4, -1, 1, 3, 5]; // do ré mi fa sol la si
  return QUINTES[ton.t.l] + 7 * ton.t.a - (ton.mode === 'mineur' ? 3 : 0);
}
export const distanceQuintes = (a: Ton, b: Ton) => Math.abs(armureTon(a) - armureTon(b));

const triadeDegre = (ton: Ton, k: number): Accord => {
  const Q: Record<Mode, Qualite[]> = { majeur: ['M', 'm', 'm', 'M', 'M', 'm', 'dim'], mineur: ['m', 'dim', 'M', 'm', 'M', 'M', 'dim'] };
  const alt = ton.mode === 'mineur' && (k === 4 || k === 6) ? (k === 6 ? 1 : 0) : 0;
  return acc(degre(ton, k, alt), Q[ton.mode][k]);
};
export const tonique = (ton: Ton): Accord => acc(ton.t, ton.mode === 'majeur' ? 'M' : 'm');
export const dominante7 = (ton: Ton): Accord => acc(degre(ton, 4), '7');
export const septiemeDim = (ton: Ton): Accord => acc(degre(ton, 6, ton.mode === 'mineur' ? 1 : 0), '°7');
export const sixteAllemande = (ton: Ton): Accord => acc(degre(ton, 5, ton.mode === 'majeur' ? -1 : 0), 'all6');
export const napolitaine = (ton: Ton): Accord => acc(degre(ton, 1, -1), 'M', 1);

/** Accords diatoniques (triades), avec en mineur les variantes naturelles (v, VII) en plus. */
export function diatoniques(ton: Ton): Accord[] {
  const res = Array.from({ length: 7 }, (_, k) => triadeDegre(ton, k));
  if (ton.mode === 'mineur') res.push(acc(degre(ton, 4), 'm'), acc(degre(ton, 6), 'M'));
  return res;
}
export const estDiatonique = (a: Accord, ton: Ton) => diatoniques(ton).some((d) => memesTouches(d, { ...a, basse: 0 }) && d.q === a.q);

// ---------------------------------------------------------------- chiffrage
const R = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const MAJEURS: Qualite[] = ['M', 'aug', '7', 'maj7', 'sus4', 'sus2'];
const FIGURES: Record<string, string[]> = { triade: ['', '6', '6/4'], septieme: ['7', '6/5', '4/3', '4/2'] };

export function romain(a: Accord, ton: Ton): string {
  const k = mod7(a.fond.l - ton.t.l);
  let diff = mod12(pcT(a.fond) - pcT(ton.t) - ECHELLE[ton.mode][k] + 6) - 6;
  if (ton.mode === 'mineur' && k === 6 && diff === 1 && ['dim', '°7', 'ø7'].includes(a.q)) diff = 0; // sensible du mineur harmonique
  const r = MAJEURS.includes(a.q) ? R[k] : R[k].toLowerCase();
  const sept = SEPTIEMES.includes(a.q), basse = a.basse ?? 0;
  const deco = a.q === 'dim' || a.q === '°7' ? '°' : a.q === 'ø7' ? 'ø' : a.q === 'aug' ? '+' : a.q === 'maj7' ? 'maj' : '';
  const fig = (sept ? FIGURES.septieme : FIGURES.triade)[basse] ?? '';
  return (diff < 0 ? '♭'.repeat(-diff) : '♯'.repeat(Math.max(0, diff))) + r + deco + fig;
}

/** Degré d'un accord dans une tonalité : « iv », « V7/V », « vii°7/iv », « ♭II6 », « +6 all. »… */
export function chiffrer(a: Accord, ton: Ton): string {
  if (a.q === 'all6') return '+6 all.';
  const k = mod7(a.fond.l - ton.t.l);
  const diatonique = estDiatonique(a, ton) || (a.q === '7' && k === 4 && memeT(a.fond, degre(ton, 4))) || memesTouches({ ...a, basse: 0 }, septiemeDim(ton));
  if (!diatonique) {
    const exception = ton.mode === 'mineur' && a.q === 'M' && (k === 0 || k === 3);   // tierce picarde, IV dorien
    const napo = a.q === 'M' && k === 1 && memeT(a.fond, degre(ton, 1, -1));
    const fig = (SEPTIEMES.includes(a.q) ? FIGURES.septieme : FIGURES.triade)[a.basse ?? 0] ?? '';
    const cibleDe = (c: Tonique) => diatoniques(ton).find((d) => memeT(d.fond, c) && d.q !== 'dim');
    if ((a.q === '7' || a.q === 'M') && !exception && !napo) {
      const t = cibleDe(transposer(a.fond, 3, 5));
      if (t && !memeT(t.fond, ton.t)) return `V${fig}/${romain(t, ton)}`;
    }
    if (a.q === '°7' || a.q === 'dim') {
      const t = cibleDe(transposer(a.fond, 1, 1));
      if (t) return `vii°${fig}/${romain(t, ton)}`;
    }
  }
  return romain(a, ton);
}

/** Rôle en mots : tonique, dominante, napolitaine, emprunt… */
export function roleDe(a: Accord, ton: Ton): string {
  if (a.q === 'all6') return 'sixte augmentée';
  const ch = chiffrer(a, ton);
  if (ch.includes('/')) return ch.startsWith('vii') ? 'sensible secondaire' : 'dominante secondaire';
  if (/^♭II/.test(ch)) return 'napolitaine';
  const k = mod7(a.fond.l - ton.t.l);
  const base = ['tonique', 'sous-dominante', 'médiante', 'sous-dominante', 'dominante', 'sus-dominante', 'sensible'][k];
  if (!estDiatonique(a, ton) && !(k === 4 && a.q === '7') && !(k === 6 && a.q === '°7')) {
    if (ton.mode === 'mineur' && k === 0 && a.q === 'M') return 'tierce picarde';
    if (/^[♭♯]/.test(ch)) return 'couleur chromatique';
    return 'emprunt';
  }
  return k === 4 ? 'dominante' : k === 6 ? (['dim', '°7'].includes(a.q) ? 'dominante (sensible)' : 'sous-tonique') : base;
}

// ---------------------------------------------------------------- conduite des voix (SATB)
export interface NoteVoix { midi: number; nom: string; t: Tonique }
export type Voicing = [NoteVoix, NoteVoix, NoteVoix, NoteVoix]; // basse, ténor, alto, soprano

const PLAGES: [number, number][] = [[40, 62], [48, 67], [55, 74], [60, 79]];
function hauteurs(t: Tonique, [min, max]: [number, number]): number[] {
  const res: number[] = [];
  for (let m = min; m <= max; m++) if (mod12(m) === pcT(t)) res.push(m);
  return res;
}

function voicings(a: Accord): { v: Voicing; cout: number }[] {
  const m = membres(a), basse = a.basse ?? 0, res: { v: Voicing; cout: number }[] = [];
  const reste = m.map((_, i) => i).filter((i) => i !== basse);
  const options: { haut: number[]; cout: number }[] = [];
  if (m.length === 4) options.push({ haut: reste, cout: 0 });
  else {
    const doubler = basse === 2 ? [[2, 0]] : [[0, 0], [2, 1.5], [1, 4]];   // 6/4 : on double la basse
    doubler.forEach(([d, c]) => options.push({ haut: [...reste, d], cout: c }));
  }
  const perms = (x: number[]): number[][] => x.length <= 1 ? [x] : x.flatMap((e, i) => perms([...x.slice(0, i), ...x.slice(i + 1)]).map((p) => [e, ...p]));
  for (const { haut, cout } of options) {
    for (const b of hauteurs(m[basse], PLAGES[0])) {
      for (const p of perms(haut)) {
        for (const t of hauteurs(m[p[0]], PLAGES[1])) {
          if (t <= b) continue;
          for (const al of hauteurs(m[p[1]], PLAGES[2])) {
            if (al <= t || al - t > 12) continue;
            for (const s of hauteurs(m[p[2]], PLAGES[3])) {
              if (s <= al || s - al > 12) continue;
              const n = (mid: number, i: number): NoteVoix => ({ midi: mid, nom: nomNote(m[i]), t: m[i] });
              res.push({ v: [n(b, basse), n(t, p[0]), n(al, p[1]), n(s, p[2])], cout: cout + (t - b > 19 ? 1 : 0) });
            }
          }
        }
      }
    }
  }
  const vus = new Set<string>();
  return res.filter((x) => { const k = x.v.map((y) => y.midi).join(','); if (vus.has(k)) return false; vus.add(k); return true; });
}

function transition(a: Accord, v1: Voicing, b: Accord, v2: Voicing): number {
  let c = 0;
  for (let i = 0; i < 4; i++) {
    const d = Math.abs(v2[i].midi - v1[i].midi);
    c += i === 0 ? d * 0.35 : d + (d > 7 ? (d - 7) * 2 : 0);
  }
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const i1 = mod12(v1[j].midi - v1[i].midi), i2 = mod12(v2[j].midi - v2[i].midi);
    const bouge = v1[i].midi !== v2[i].midi && v1[j].midi !== v2[j].midi;
    if (bouge && ((i1 === 7 && i2 === 7) || (i1 === 0 && i2 === 0))) c += 60;   // quintes ou octaves parallèles
  }
  // la septième descend, la sensible d'une dominante monte
  const m = membres(a);
  if (SEPTIEMES.includes(a.q) && a.q !== 'all6') {
    const sept = pcT(m[3]);
    v1.forEach((n, i) => { if (mod12(n.midi) === sept) { const d = v2[i].midi - n.midi; if (!(d === -1 || d === -2)) c += 5; } });
  }
  if ((a.q === '7' || a.q === 'M') && memeT(transposer(a.fond, 3, 5), b.fond)) {
    const sens = pcT(m[1]);
    v1.forEach((n, i) => { if (i === 3 && mod12(n.midi) === sens && v2[i].midi - n.midi !== 1) c += 4; });
  }
  return c;
}

/** Voicings à quatre voix qui s'enchaînent le plus souplement possible, sans quintes ni octaves parallèles. */
export function conduire(accords: Accord[]): Voicing[] {
  if (!accords.length) return [];
  const V = accords.map(voicings);
  const cout: number[][] = [], prec: number[][] = [];
  cout[0] = V[0].map((x) => x.cout + Math.abs(x.v[3].midi - 69) * 0.4 + (x.v[3].midi - x.v[1].midi > 19 ? 2 : 0));
  for (let k = 1; k < V.length; k++) {
    cout[k] = []; prec[k] = [];
    V[k].forEach((x, j) => {
      let best = Infinity, arg = 0;
      V[k - 1].forEach((y, i) => {
        const c = cout[k - 1][i] + transition(accords[k - 1], y.v, accords[k], x.v);
        if (c < best) { best = c; arg = i; }
      });
      cout[k][j] = best + x.cout; prec[k][j] = arg;
    });
  }
  let j = cout[V.length - 1].indexOf(Math.min(...cout[V.length - 1]));
  const res: Voicing[] = [];
  for (let k = V.length - 1; k >= 0; k--) { res.unshift(V[k][j].v); if (k) j = prec[k][j]; }
  return res;
}

/** Les paires de voix qui font des quintes ou octaves parallèles (pour vérifier). */
export function paralleles(v: Voicing[]): string[] {
  const res: string[] = [], N = ['basse', 'ténor', 'alto', 'soprano'];
  for (let k = 1; k < v.length; k++) for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const i1 = mod12(v[k - 1][j].midi - v[k - 1][i].midi), i2 = mod12(v[k][j].midi - v[k][i].midi);
    const bouge = v[k - 1][i].midi !== v[k][i].midi && v[k - 1][j].midi !== v[k][j].midi;
    if (bouge && ((i1 === 7 && i2 === 7) || (i1 === 0 && i2 === 0))) res.push(`${i1 ? 'quintes' : 'octaves'} ${N[i]}-${N[j]} (accords ${k} et ${k + 1})`);
  }
  return res;
}

// ---------------------------------------------------------------- modulations
export interface Etape { a: Accord; nom: string; de: string; vers: string; pivot?: boolean }
export interface Chemin {
  id: string; nom: string; type: string; famille: 'doux' | 'dramatique' | 'cinema' | 'franc';
  couleur: string; resume: string; explication: string; pourquoi: string; essai: string; etapes: Etape[];
}

export function modulations(A: Ton, B: Ton): Chemin[] {
  if (memeTon(A, B)) return [];
  const IA = tonique(A), IB = tonique(B), V7A = dominante7(A), V7B = dominante7(B);
  const IB64 = { ...IB, basse: 2 };
  const nA = nomTon(A).toLowerCase(), nB = nomTon(B).toLowerCase();
  const tA = nomTonCourt(A), tB = nomTonCourt(B);
  const e = (a: Accord, pivot = false): Etape => {
    const dansA = estDiatonique(a, A) || memeAccord(a, V7A) || (A.mode === 'mineur' && a.q === 'M' && memeT(a.fond, A.t));
    const dansB = estDiatonique(a, B) || memeAccord(a, V7B) || (memeAccord({ ...a, basse: 0 }, IB));
    return { a, nom: nomAccord(a), de: dansA || pivot ? chiffrer(a, A) : '—', vers: dansB || pivot ? chiffrer(a, B) : '—', pivot };
  };
  const res: Chemin[] = [];

  // 1. accord pivot (diatonique dans les deux tonalités ; en mineur, la tierce picarde compte comme emprunt)
  const candidatsA = [...diatoniques(A), ...(A.mode === 'mineur' ? [acc(A.t, 'M')] : [])];
  const SCORE_B: Record<number, number> = { 0: 0, 1: 3, 2: 1.5, 3: 3, 4: 1, 5: 2.5, 6: 0 };
  const pivots = candidatsA.filter((a) => a.q !== 'dim' && estDiatonique(a, B)).map((a) => {
    const kA = mod7(a.fond.l - A.t.l), kB = mod7(a.fond.l - B.t.l);
    const picarde = A.mode === 'mineur' && a.q === 'M' && memeT(a.fond, A.t);
    return { a, picarde, score: SCORE_B[kB] + (kA === 0 && !picarde ? -1 : 0.5) - (picarde ? 0.3 : 0) };
  }).sort((x, y) => y.score - x.score);
  pivots.slice(0, 2).forEach(({ a, picarde }, i) => {
    const seq = picarde ? [IA, V7A, a, V7B, IB] : memeAccord(a, IA) ? [IA, V7B, IB] : [IA, a, V7B, IB];
    const ch = seq.map((x) => e(x, memeAccord(x, a)));
    const cA = chiffrer(a, A), cB = chiffrer(a, B);
    res.push({
      id: `pivot-${i}`, nom: `Pivot : ${nomAccord(a).toLowerCase()}`, type: 'Accord pivot', famille: 'doux',
      couleur: picarde ? 'Douce, lumineuse' : 'Douce, naturelle',
      resume: `${nomAccord(a)} est le ${cA}${picarde ? ' (tierce picarde)' : ''} en ${tA} et le ${cB} en ${tB}.`,
      explication: `${picarde ? `On éclaire d’abord la tonique (${tA} devient ${nomAccord(a).toLowerCase()}), puis cet` : 'Cet'} accord change de rôle : entendu comme ${cA} de ${nA}, il devient le ${cB} de ${nB}, et la dominante ${nomAccord(V7B).toLowerCase()} confirme la nouvelle tonalité.`,
      pourquoi: `${nomAccord(a)} appartient aux deux tonalités. L’oreille l’entend d’abord dans l’ancienne, puis l’accord suivant lui donne un nouveau sens après coup.`,
      essai: `Allonge ${nomAccord(a).toLowerCase()} sur deux mesures : plus il dure, plus la bascule surprend.`,
      etapes: ch,
    });
  });

  // 2. septième diminuée réinterprétée
  const dimB = septiemeDim(B);
  const lecturesA = [IA, ...diatoniques(A).slice(1, 7).filter((d) => d.q !== 'dim')].map((cibleA) => ({ cibleA, dim: acc(transposer(cibleA.fond, 6, 11), '°7') }));
  const lect = lecturesA.find((x) => memesTouches(x.dim, dimB));
  if (lect) {
    const deA = chiffrer(lect.dim, A);
    res.push({
      id: 'dim7', nom: 'Septième diminuée réinterprétée', type: 'Enharmonique', famille: 'dramatique', couleur: 'Dramatique',
      resume: `${nomAccord(lect.dim)} (${deA} en ${tA}) se relit ${nomAccord(dimB).toLowerCase()}, sensible de ${tB}.`,
      explication: `${nomAccord(lect.dim)} annonce normalement ${memeAccord(lect.cibleA, IA) ? `le retour à ${tA}` : nomAccord(lect.cibleA).toLowerCase()}. En changeant l’orthographe (${notesAccord(lect.dim).join(' ')} = ${notesAccord(dimB).join(' ')}), le même accord devient la sensible de ${nB}.`,
      pourquoi: 'Une septième diminuée est symétrique : ses quatre notes sont à égale distance, elle peut donc mener vers quatre tonalités. L’oreille ne sait laquelle qu’à la résolution.',
      essai: 'Fais-la en trémolo de cordes avec un crescendo : c’est le geste romantique par excellence.',
      etapes: [e(IA), { ...e(lect.dim, true), nom: `${nomAccord(lect.dim)} = ${nomAccord(dimB).replace(/°7$/, '°7')}`, de: deA, vers: `= ${chiffrer(dimB, B)}` }, e(IB64), e(V7B), e(IB)],
    });
  }

  // 3. septième de dominante relue comme sixte allemande de la nouvelle tonalité
  const all = sixteAllemande(B), dom = acc(all.fond, '7');
  const lectureDom = memesTouches(dom, V7A) || chiffrer(dom, A).includes('/');
  if (lectureDom && memesTouches(dom, all)) {
    res.push({
      id: 'allemande', nom: `${nomAccord(dom)} devient sixte allemande`, type: 'Enharmonique', famille: 'dramatique', couleur: 'Grandiose',
      resume: `${nomAccord(dom)} sonne comme une dominante (${chiffrer(dom, A)}), mais se résout en sixte augmentée.`,
      explication: `En ${tA}, ${nomAccord(dom).toLowerCase()} semble partir vers ${nomAccord(acc(transposer(dom.fond, 3, 5), 'M')).toLowerCase()}. Écrit ${notesAccord(all).join(' ')}, c’est la sixte allemande de ${nB} : les voix extrêmes s’écartent vers ${nomNote(degre(B, 4))}.`,
      pourquoi: `${nomAccord(dom)} et la sixte allemande de ${tB} ont exactement les mêmes touches. L’oreille attend une résolution ; la basse qui descend d’un demi-ton la détourne.`,
      essai: 'Mets la sixte en tutti fortissimo, puis le 6/4 en retenue : effet de porte qui s’ouvre.',
      etapes: [e(IA), { a: all, nom: `${nomAccord(dom)} = sixte all.`, de: chiffrer(dom, A), vers: '+6 all.', pivot: true }, e(IB64), e(V7B), e(IB)],
    });
  }

  // 4. note commune entre les deux toniques
  const communes = membres(IA).filter((x) => membres(IB).some((y) => pcT(y) === pcT(x)));
  if (communes.length && !estDiatonique(IB, A)) {
    const note = nomNote(communes[0]);
    res.push({
      id: 'commune', nom: `Glissement sur la note ${note}`, type: 'Note commune', famille: 'cinema', couleur: 'Cinéma, suspendue',
      resume: `${NomNote(communes[0])} reste en place, tout le reste glisse.`,
      explication: `${tA} et ${tB} partagent la note ${note}. On la garde (idéalement au sommet) et les autres voix glissent d’un demi-ton ou d’un ton : la lumière change sans transition.`,
      pourquoi: 'Deux accords qui partagent une note créent un fil continu, même si le reste de l’harmonie saute loin. C’est le procédé des médiantes chromatiques des musiques de film.',
      essai: `Confie le ${note} à un cor seul, tenu, pendant que les cordes changent d’accord dessous.`,
      etapes: [e(IA), { ...e(IB), pivot: true, vers: `${chiffrer(IB, B)} (${note} tenu)` }, e(V7B), e(IB)],
    });
  }

  // 5. dominante attaquée directement (tonalités proches)
  if (distanceQuintes(A, B) <= 2 && membres(V7B).some((x) => membres(IA).some((y) => pcT(y) === pcT(x)))) {
    res.push({
      id: 'dominante', nom: `Droit sur ${nomAccord(V7B).toLowerCase()}`, type: 'Dominante', famille: 'doux', couleur: 'Simple, efficace',
      resume: `On enchaîne directement la dominante de ${tB}.`,
      explication: `Entre tonalités proches, inutile de préparer : ${nomAccord(V7B).toLowerCase()} partage des notes avec ${tA} et entraîne tout seul vers ${nB}.`,
      pourquoi: 'La dominante est l’accord qui définit le mieux une tonalité : sa sensible et sa septième appellent une seule résolution.',
      essai: 'Place la dominante sur le temps fort qui précède le nouveau thème.',
      etapes: [e(IA), e(V7B), e(IB)],
    });
  }

  // 6. coupure franche
  res.push({
    id: 'directe', nom: 'Coupure franche', type: 'Directe', famille: 'franc', couleur: 'Abrupte',
    resume: `Cadence en ${tA}, silence, puis on attaque en ${tB}.`,
    explication: `On termine la phrase en ${nA}, puis on attaque directement la dominante de ${nB}. Pas de préparation : le changement est assumé.`,
    pourquoi: 'La cadence ferme clairement la première tonalité ; le saut devient un effet de montage, comme un changement de plan.',
    essai: `Place la coupure sur un changement de section, avec un temps de silence avant ${nomAccord(V7B).toLowerCase()}.`,
    etapes: [e(IA), e(V7A), e(IA), e(V7B), e(IB)],
  });
  return res;
}

// ---------------------------------------------------------------- palette de couleurs
export interface Couleur { id: string; a: Accord; nom: string; chiffre: string; couleur: string; texte: string; phrase: Accord[]; resolution: string }
export interface Famille { titre: string; aide: string; famille: string; couleurs: Couleur[] }

const MEDIANTES: Record<string, string> = {
  '2,4,M': 'Héroïque, éclatant', '2,4,m': 'Suspendu', '2,3,m': 'Sombre, voilé', '2,3,M': 'Héroïque',
  '5,8,m': 'Chute dans l’ombre', '5,8,M': 'Grandeur sombre', '5,9,M': 'Merveilleux, irréel', '5,9,m': 'Nostalgie',
};

/** Transformations néo-riemanniennes d'une triade. */
export function transformer(a: Accord, op: 'P' | 'L' | 'R'): Accord {
  const maj = a.q === 'M';
  if (op === 'P') return acc(a.fond, maj ? 'm' : 'M');
  if (op === 'R') return maj ? acc(transposer(a.fond, 5, 9), 'm') : acc(transposer(a.fond, 2, 3), 'M');
  return maj ? acc(transposer(a.fond, 2, 4), 'm') : acc(transposer(a.fond, 5, 8), 'M');
}

export function palette(ton: Ton): Famille[] {
  const I = tonique(ton), V7 = dominante7(ton), mineur = ton.mode === 'mineur';
  const c = (id: string, a: Accord, couleur: string, texte: string, phrase: Accord[], resolution: string): Couleur =>
    ({ id, a, nom: nomAccord(a), chiffre: a.q === 'all6' ? '+6' : chiffrer(a, ton), couleur, texte, phrase, resolution });
  const communes = (a: Accord) => membres(a).filter((x) => membres(I).some((y) => pcT(y) === pcT(x))).map(nomNote);
  const tc = nomTonCourt(ton);

  const modales: Couleur[] = mineur ? [
    c('dorien', acc(degre(ton, 3), 'M'), 'Lumière inattendue', `Le ${nomNote(degre(ton, 5, 1))} vient du mode dorien : un rayon de lumière dans le mineur, très utilisé pour les thèmes nostalgiques.`, [I, acc(degre(ton, 3), 'M'), I], 'Revient vers la tonique ou passe par la dominante.'),
    c('VII', acc(degre(ton, 6), 'M'), 'Épique, modal', 'Le septième degré naturel, sans sensible : la cadence VII → i sonne héroïque et ancienne, typique des BO.', [I, acc(degre(ton, 5), 'M'), acc(degre(ton, 6), 'M'), I], 'Remplace la dominante pour une fin sans tension.'),
    c('picarde', acc(ton.t, 'M'), 'Résolution lumineuse', `La tierce picarde : finir en majeur une pièce en ${tc}. Peut aussi servir de pivot vers ${nomNote(degre(ton, 3))}.`, [acc(degre(ton, 3), 'm'), V7, acc(ton.t, 'M')], 'Fin de pièce, ou dominante du iv.'),
    c('eolien', acc(degre(ton, 4), 'm'), 'Dominante sans tension', `Dominante mineure, sans ${nomNote(degre(ton, 6, 1))} : le son modal, médiéval, qui évite la cadence tonale.`, [I, acc(degre(ton, 4), 'm'), I], 'Repos modal, son ancien.'),
  ] : [
    c('iv', acc(degre(ton, 3), 'm'), 'Mélancolie soudaine', 'Le iv mineur, emprunté au mode mineur : le nuage qui passe devant le soleil. Classique avant un retour à la tonique.', [I, acc(degre(ton, 3), 'M'), acc(degre(ton, 3), 'm'), I], 'Cadence plagale mineure : iv → I.'),
    c('bVI', acc(degre(ton, 5, -1), 'M'), 'Grandeur sombre', 'Le ♭VI, emprunté au mineur : large, épique, un peu tragique.', [I, acc(degre(ton, 5, -1), 'M'), acc(degre(ton, 6, -1), 'M'), I], '♭VI → ♭VII → I : la cadence « héroïque ».'),
    c('bVII', acc(degre(ton, 6, -1), 'M'), 'Épique, rock', 'Le ♭VII du mode mixolydien : une dominante sans sensible, ouverte.', [I, acc(degre(ton, 6, -1), 'M'), acc(degre(ton, 3), 'M'), I], 'Retour à I par mouvement de ton.'),
    c('bIII', acc(degre(ton, 2, -1), 'M'), 'Héroïque', 'Le ♭III : un majeur posé sur la tierce mineure, fier et coloré.', [I, acc(degre(ton, 2, -1), 'M'), acc(degre(ton, 3), 'M'), I], 'Passe par IV pour revenir.'),
  ];

  const chromatiques: Couleur[] = [
    c('napolitaine', napolitaine(ton), 'Douleur, gravité', 'L’accord napolitain : le deuxième degré abaissé, presque toujours avec la tierce à la basse. Il rend la cadence plus lourde et plus tragique.', [I, napolitaine(ton), V7, I], `${nomNote(degre(ton, 1, -1))} descend sur la sensible ${nomNote(degre(ton, 6, mineur ? 1 : 0))} : une tierce diminuée expressive.`),
    c('allemande', sixteAllemande(ton), 'Tension maximale', `${notesAccord(sixteAllemande(ton))[0]} et ${notesAccord(sixteAllemande(ton))[3]} forment une sixte augmentée qui s’ouvre sur l’octave ${nomNote(degre(ton, 4))}. Elle sonne comme un ${nomAccord(acc(sixteAllemande(ton).fond, '7')).toLowerCase()} mais se résout tout autrement.`, [I, sixteAllemande(ton), { ...I, basse: 2 }, V7, I], `Les voix extrêmes s’écartent vers ${nomNote(degre(ton, 4))}.`),
    c('dim7', septiemeDim(ton), 'Angoisse, suspense', 'La septième diminuée : symétrique, instable, elle peut mener vers quatre tonalités selon sa lecture.', [I, septiemeDim(ton), I], `Se résout sur ${tc}, ou se relit pour moduler.`),
    c('VdeV', acc(degre(ton, 1), '7'), 'Élan', `La dominante de la dominante : elle pousse vers ${nomAccord(V7).toLowerCase()} avec un ${nomNote(transposer(degre(ton, 1), 2, 4))} qui monte sur ${nomNote(degre(ton, 4))}.`, [I, acc(degre(ton, 1), '7'), V7, I], 'Prépare une cadence plus forte.'),
  ];

  const choix: [number, number, Qualite][] = mineur ? [[2, 4, 'M'], [5, 8, 'm'], [2, 4, 'm'], [5, 9, 'm']] : [[2, 4, 'M'], [5, 9, 'M'], [5, 8, 'm'], [2, 3, 'm']];
  const mediantes = choix.map(([l, s, q]) => {
    const a = acc(transposer(ton.t, l, s), q), com = communes(a);
    return { ...c(`med-${l}-${s}-${q}`, a, MEDIANTES[`${l},${s},${q}`], `${com.length ? `Garde ${com.join(' et ')}, tout le reste change de couleur` : `Aucune note commune avec ${tc} : le choc de lumière des grands moments`}.`, [I, a, I], com.length ? `Note commune ${com.join(', ')}.` : 'Effet de surprise.'), chiffre: romain(a, ton) };
  });

  const ops: ['P' | 'L' | 'R' | 'PL', string, string][] = [
    ['P', 'Même fondamentale, mode opposé', 'P (parallèle) : seule la tierce bouge d’un demi-ton.'],
    ['R', 'Relatif', 'R (relatif) : une seule note bouge d’un ton ; on passe au relatif.'],
    ['L', 'Échange de sensible', 'L (échange de sensible) : une seule note bouge d’un demi-ton ; deux notes restent en place.'],
    ['PL', 'Deux pas', 'P puis L : deux petits gestes, une tonalité lointaine.'],
  ];
  const transformations = ops.map(([op, couleur, texte]) => {
    const a = op === 'PL' ? transformer(transformer(I, 'P'), 'L') : transformer(I, op);
    const phrase = op === 'PL' ? [I, transformer(I, 'P'), a] : [I, a, I];
    return { ...c(`plr-${op}`, a, couleur, `${texte} ${nomAccord(I)} → ${nomAccord(a)}.`, phrase, op === 'PL' ? `Par ${nomAccord(transformer(I, 'P')).toLowerCase()}.` : `${communes(a).length} note${communes(a).length > 1 ? 's' : ''} commune${communes(a).length > 1 ? 's' : ''}.`), chiffre: op };
  });

  return [
    { titre: mineur ? 'Couleurs modales' : 'Emprunts au mineur', aide: mineur ? 'même tonique, autre mode' : 'le mode mineur de même tonique', famille: 'Emprunt modal', couleurs: modales },
    { titre: 'Accords chromatiques', aide: 'la tension classique', famille: 'Accord chromatique', couleurs: chromatiques },
    { titre: 'Médiantes chromatiques', aide: 'le son des musiques de film', famille: 'Médiante chromatique', couleurs: mediantes },
    { titre: 'Transformations P, L, R', aide: 'une ou deux notes bougent, l’accord change de monde', famille: 'Transformation', couleurs: transformations },
  ];
}

// ---------------------------------------------------------------- reconnaissance (jeu au clavier)
const ORDRE_QUALITES: Qualite[] = ['M', 'm', '7', 'm7', 'maj7', 'ø7', '°7', 'dim', 'aug', 'sus4', 'sus2'];
const PAS_DEPUIS_TONIQUE: [number, number][] = [[0, 0], [1, 1], [1, 2], [2, 3], [2, 4], [3, 5], [3, 6], [4, 7], [5, 8], [5, 9], [6, 10], [6, 11]];
/** Orthographe d'une classe de hauteur dans une tonalité (♭2, ♭3, ♯4, ♭6, ♭7 pour les notes hors gamme). */
export function epelerDans(pc: number, ton: Ton): Tonique {
  const r = mod12(pc - pcT(ton.t));
  if (ton.mode === 'mineur' && r === 11) return transposer(ton.t, 6, 11);
  const [l, s] = PAS_DEPUIS_TONIQUE[r];
  return transposer(ton.t, l, s);
}

/** Accord reconnu à partir des touches enfoncées (au moins 3 classes de hauteur, ou 2 avec la basse). */
export function reconnaitreAccord(midis: number[], ton: Ton): Accord | null {
  const pcs = [...new Set(midis.map(mod12))];
  if (pcs.length < 3) return null;
  const basse = mod12(Math.min(...midis));
  let meilleur: { a: Accord; score: number } | null = null;
  for (const racine of pcs) {
    ORDRE_QUALITES.forEach((q, rang) => {
      const modele = INTERVALLES[q].map(([, s]) => mod12(racine + s));
      const exact = modele.length === pcs.length && pcs.every((p) => modele.includes(p));
      const sansQuinte = modele.length === 4 && pcs.length === 3 && pcs.every((p) => modele.includes(p)) && !pcs.includes(mod12(racine + INTERVALLES[q][2][1]));
      if (!exact && !sansQuinte) return;
      const fond = epelerDans(racine, ton);
      const a = acc(fond, q);
      const iBasse = membres(a).findIndex((m) => pcT(m) === basse);
      const score = (exact ? 10 : 6) + (racine === basse ? 3 : 0) - rang * 0.1 + (estDiatonique(a, ton) || memeAccord(a, dominante7(ton)) ? 1 : 0);
      if (!meilleur || score > meilleur.score) meilleur = { a: { ...a, basse: Math.max(0, iBasse) }, score };
    });
  }
  return meilleur ? (meilleur as { a: Accord }).a : null;
}

// profils de Krumhansl-Kessler
const PROFIL_MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const PROFIL_MIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
function correlation(x: number[], y: number[]): number {
  const mx = x.reduce((a, b) => a + b, 0) / 12, my = y.reduce((a, b) => a + b, 0) / 12;
  let n = 0, dx = 0, dy = 0;
  for (let i = 0; i < 12; i++) { n += (x[i] - mx) * (y[i] - my); dx += (x[i] - mx) ** 2; dy += (y[i] - my) ** 2; }
  return dx && dy ? n / Math.sqrt(dx * dy) : 0;
}
/** Tonalité la plus probable d'une suite d'accords (les plus récents comptent davantage). */
export function devinerTon(accords: Accord[], precedente: Ton | null = null): { ton: Ton; confiance: number } | null {
  if (!accords.length) return null;
  const h = Array(12).fill(0);
  accords.forEach((a, i) => {
    const w = 0.6 + 0.4 * (i + 1) / accords.length;
    pcsAccord(a).forEach((p) => { h[p] += w; });
    h[pcT(membres(a)[a.basse ?? 0])] += 0.5 * w;
  });
  const scores = TOUS_LES_TONS.map((ton) => {
    const p = ton.mode === 'majeur' ? PROFIL_MAJ : PROFIL_MIN, r = pcT(ton.t);
    const diat = accords.filter((a) => estDiatonique({ ...a, basse: 0 }, ton) || memeAccord(a, dominante7(ton)) || (a.q === '°7' && memesTouches(a, septiemeDim(ton)))).length / accords.length;
    const I = tonique(ton);
    const repos = (memesTouches({ ...accords[0], basse: 0 }, I) ? 0.18 : 0) + (memesTouches({ ...accords[accords.length - 1], basse: 0 }, I) ? 0.1 : 0);
    const estDom = (a: Accord) => memeAccord({ ...a, basse: 0 }, dominante7(ton)) || (a.q === 'M' && memeT(a.fond, degre(ton, 4)) && ton.mode === 'mineur');
    const cadence = (accords.some(estDom) ? 0.2 : 0) + (estDom(accords[accords.length - 1]) ? 0.1 : 0);
    const garde = precedente && memeTon(precedente, ton) ? 0.08 : 0;      // évite de changer d'avis à chaque accord
    return { ton, s: correlation(h, Array.from({ length: 12 }, (_, i) => p[mod12(i - r)])) + 0.25 * diat + repos + cadence + garde };
  }).sort((a, b) => b.s - a.s);
  const ex = scores.map((x) => Math.exp((x.s - scores[0].s) / 0.06)), total = ex.reduce((a, b) => a + b, 0);
  return { ton: scores[0].ton, confiance: ex[0] / total };
}

export interface Suite { titre: string; detail: string; accords: Accord[] }
/** Et ensuite ? Résoudre, surprendre ou moduler après l'accord joué. */
export function suitesApres(a: Accord, ton: Ton): { resoudre: Suite[]; surprendre: Suite[]; moduler: Suite[] } {
  const res = { resoudre: [] as Suite[], surprendre: [] as Suite[], moduler: [] as Suite[] };
  const s = (titre: string, detail: string, accords: Accord[]) => ({ titre, detail, accords });
  const dominant = a.q === '7' || (a.q === 'M' && memeAccord({ ...a, basse: 0 }, acc(degre(ton, 4), 'M')));
  if (dominant) {
    const cible = transposer(a.fond, 3, 5);
    const estTonique = memeT(cible, ton.t);
    const q: Qualite = estTonique ? (ton.mode === 'majeur' ? 'M' : 'm') : (diatoniques(ton).slice(0, 7).find((d) => memeT(d.fond, cible))?.q ?? 'M');
    const T = acc(cible, q === 'dim' ? 'M' : q);
    res.resoudre.push(s(nomAccord(T), estTonique ? 'cadence parfaite' : `résolution sur ${chiffrer(T, ton)}`, [a, T]));
    if (q === 'm') res.resoudre.push(s(nomAccord(acc(cible, 'M')), 'tierce picarde, fin lumineuse', [a, acc(cible, 'M')]));
    const rompue = q === 'm' ? acc(transposer(cible, 5, 8), 'M') : acc(transposer(cible, 5, 9), 'm');
    res.surprendre.push(s(nomAccord(rompue), `cadence rompue (${chiffrer(rompue, ton)})`, [a, rompue]));
    const eclat = acc(transposer(cible, 2, 4), 'M');
    res.surprendre.push(s(nomAccord(eclat), 'médiante chromatique, éclat', [a, eclat]));
    if (a.q === '7') {
      const nouveau: Ton = { t: transposer(a.fond, 2, 4), mode: 'mineur' };
      const all = sixteAllemande(nouveau);
      res.moduler.push(s(`Vers ${nomTonCourt(nouveau)}`, `${nomAccord(a)} relu comme sixte allemande`, [all, { ...tonique(nouveau), basse: 2 }, dominante7(nouveau), tonique(nouveau)]));
    }
    if (estTonique) {
      const ivDom = acc(ton.t, '7'), iv = acc(degre(ton, 3), ton.mode === 'majeur' ? 'M' : 'm');
      res.moduler.push(s(`${nomAccord(ivDom)} → ${nomTonCourt({ t: degre(ton, 3), mode: ton.mode })}`, 'tonicise la sous-dominante', [a, ivDom, iv]));
    }
  } else {
    const k = mod7(a.fond.l - ton.t.l);
    const SUITE: Record<number, [number, string][]> = { 0: [[3, 'vers la sous-dominante'], [4, 'vers la dominante']], 1: [[4, 'ii puis V : la préparation classique']], 2: [[5, 'enchaînement par quintes']], 3: [[4, 'vers la dominante'], [0, 'cadence plagale']], 5: [[1, 'vers la préparation'], [3, 'vers la sous-dominante']], 6: [[0, 'la sensible se résout']], 4: [[0, 'cadence parfaite']] };
    (SUITE[k] ?? [[0, 'retour à la tonique']]).forEach(([d, txt]) => {
      const b = d === 4 ? dominante7(ton) : diatoniques(ton)[d];
      res.resoudre.push(s(nomAccord(b), `${chiffrer(b, ton)} · ${txt}`, [a, b]));
    });
    if (k === 1 || k === 3) res.surprendre.push(s(nomAccord(napolitaine(ton)), 'napolitaine avant la dominante', [a, napolitaine(ton), dominante7(ton)]));
    const med = acc(transposer(a.fond, 2, 4), 'M');
    res.surprendre.push(s(nomAccord(med), 'médiante chromatique', [a, med]));
    const triade = { ...a, basse: 0, q: (['m7', 'ø7'].includes(a.q) ? (a.q === 'm7' ? 'm' : 'dim') : a.q === 'maj7' ? 'M' : a.q) as Qualite };
    TOUS_LES_TONS.filter((t) => !memeTon(t, ton) && estDiatonique(triade, t))
      .sort((x, y) => distanceQuintes(x, ton) - distanceQuintes(y, ton)).slice(0, 2)
      .forEach((t) => res.moduler.push(s(`Vers ${nomTonCourt(t)}`, `${nomAccord(triade)} = ${chiffrer(triade, t)} de ${nomTonCourt(t)}, puis ${nomAccord(dominante7(t))}`, [a, dominante7(t), tonique(t)])));
  }
  return res;
}
