// Moteur musical : épellation des notes, armures, accords, couleurs, voisinages.
import { CATALOGUE, ESSENTIELLES, ORIGINE, ORIGINES, formuleDe, type Gamme } from './catalogue';

export const PC = [0, 2, 4, 5, 7, 9, 11];
export const FR = ['do', 'ré', 'mi', 'fa', 'sol', 'la', 'si'];
const ALT: Record<string, string> = { '-2': '𝄫', '-1.5': '¾♭', '-1': '♭', '-0.5': '½♭', '0': '', '0.5': '½♯', '1': '♯', '1.5': '¾♯', '2': '𝄪' };

/** Tonique : l = lettre (0 = do … 6 = si), a = altération en demi-tons. */
export interface Tonique { l: number; a: number }
/** Note épelée : lettre, altération, classe de hauteur (peut valoir x,5 pour un quart de ton). */
export interface Note extends Tonique { pc: number }
export interface Degre { deg: number; alt: number; semi: number; txt: string }

export const mod12 = (x: number) => ((x % 12) + 12) % 12;
export const presque = (a: number, b: number) => Math.abs(a - b) < 0.01;

export function degres(formule: string): Degre[] {
  return formule.split(' ').map((t) => {
    const deg = Number(t.replace(/[^0-9]/g, ''));
    let alt = 0;
    for (const c of t) alt += c === 'b' ? -1 : c === '#' ? 1 : c === 'd' ? -0.5 : 0;
    return { deg, alt, semi: PC[deg - 1] + alt, txt: t.replace(/b/g, '♭').replace(/#/g, '♯').replace(/d/g, '½♭') };
  });
}

export function epeler(t: Tonique, formule: string): Note[] {
  const tpc = PC[t.l] + t.a;
  return degres(formule).map((d) => {
    const l = (t.l + d.deg - 1) % 7;
    const a = mod12(tpc + d.semi - PC[l] + 6) - 6;
    return { l, a, pc: mod12(PC[l] + a) };
  });
}

export const nomNote = (n: Tonique) => FR[n.l] + (ALT[String(n.a)] ?? '');
export const NomNote = (n: Tonique) => { const s = nomNote(n); return s.charAt(0).toUpperCase() + s.slice(1); };
export const pcDe = (t: Tonique) => mod12(PC[t.l] + t.a);

// Orthographe des 12 toniques, avec les touches noires en bémols ou en dièses
export const EPELLATION_BEMOLS: Tonique[] = [[0, 0], [1, -1], [1, 0], [2, -1], [2, 0], [3, 0], [4, -1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]].map(([l, a]) => ({ l, a }));
export const EPELLATION_DIESES: Tonique[] = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0]].map(([l, a]) => ({ l, a }));

export const cleSemis = (semis: number[]) => [...new Set(semis.map(mod12))].sort((a, b) => a - b).join(',');

/** Gammes nommées, indexées par leur ensemble de notes. */
export const INDEX: Record<string, Gamme[]> = {};
CATALOGUE.forEach((g) => { const k = cleSemis(degres(g.formule).map((d) => d.semi)); (INDEX[k] = INDEX[k] || []).push(g); });

export const sansNomUsuel = (g: Gamme) => /, mode \d$/.test(g.nom);
export const ordreOrigine = (g: Gamme) => { const i = ORIGINES.indexOf(ORIGINE[g.famille]); return i < 0 ? ORIGINES.length : i; };

/** Gamme par identifiant ; « perso:0-2-3… » pour une combinaison trouvée avec l'explorateur. */
export function gammeDe(id: string): Gamme {
  const g = CATALOGUE.find((x) => x.id === id);
  if (g) return g;
  if (id.startsWith('perso:')) {
    const semis = id.slice(6).split('-').map(Number);
    const connues = INDEX[cleSemis(semis)];
    if (connues) return connues[0];
    return { id, nom: 'Gamme sans nom', famille: 'Explorateur', formule: formuleDe(semis, true), alias: '' };
  }
  return CATALOGUE[0];
}

const PROPRES = ['Arabes (maqâms)', 'Juives (klezmer, nusach)', 'Ragas indiens (thâts)'];
/** Nom de la gamme tel qu'il suit la tonique : « Ré mineur », « Ré phrygien dominant », « Ré Hijaz ». */
export function nomGamme(g: Gamme): string {
  if (g.id === 'majeur') return 'majeur';
  if (g.id === 'mineur') return 'mineur';
  if (PROPRES.includes(g.famille) || /^(Hirajoshi|In|Insen|Iwato|Kumoi|Yo|Pelog|Prométhée|Triton|Messiaen)/.test(g.nom)) return g.nom;
  return g.nom.charAt(0).toLowerCase() + g.nom.slice(1);
}
export const titreGamme = (t: Tonique, g: Gamme) => `${NomNote(t)} ${nomGamme(g)}`;

/** Autres noms à afficher (hors mentions techniques). */
export function autresNoms(g: Gamme): string {
  const memes = (INDEX[cleSemis(degres(g.formule).map((d) => d.semi))] || []).filter((x) => x.id !== g.id).map((x) => x.nom);
  return [g.alias ? `Aussi appelée : ${g.alias}` : '', memes.length ? `Mêmes notes que : ${memes.join(', ')}` : ''].filter(Boolean).join(' · ');
}

// ---------------------------------------------------------------- couleurs et description
export interface Analyse { tags: string[]; description: string }
const analyses: Record<string, Analyse> = {};

export function analyse(g: Gamme): Analyse {
  if (analyses[g.id]) return analyses[g.id];
  const sm = degres(g.formule).map((d) => d.semi), a = (x: number) => sm.some((s) => presque(s, x)), n = sm.length;
  const quart = sm.some((s) => s % 1 !== 0), entiers = sm.filter((s) => s % 1 === 0);
  const pas = sm.map((s, i) => (i + 1 < n ? sm[i + 1] : 12) - s);
  const secAug = n >= 7 && pas.some((p) => p === 3), sansDemiTon = !pas.some((p) => p <= 1);
  const k0 = cleSemis(entiers);
  const sym = !quart && entiers.slice(1).some((r) => cleSemis(entiers.map((x) => x - r)) === k0);
  const maj = a(4), min = a(3), neutre = a(3.5);
  const tags: string[] = [];
  if (maj && a(7) && !a(1) && !a(8) && !quart) tags.push('Lumineuses');
  if (min && !maj && (a(1) || a(8))) tags.push('Sombres');
  if (secAug || quart) tags.push('Orientales');
  if (sym || (!maj && !min && !neutre)) tags.push('Mystérieuses');
  if (!a(7)) tags.push('Instables');
  if (n <= 5) tags.push('Épurées');
  if (ORIGINE[g.famille] === 'Jazz et blues') tags.push('Jazz');
  const tierce = maj && min ? 'à la fois majeure et mineure' : maj ? 'majeure' : min ? 'mineure' : neutre ? 'ni majeure ni mineure (tierce neutre)' : 'sans tierce, ni majeure ni mineure';
  let base = n !== 7 ? `Gamme de ${n} notes, ${tierce}` : tierce;
  base = base.charAt(0).toUpperCase() + base.slice(1);
  const traits: string[] = [];
  if (quart) traits.push('Les quarts de ton donnent la couleur du monde arabe');
  if (sym) traits.push("Symétrique : elle se répète à l'identique, sans tonique évidente, d'où un effet flottant");
  if (a(1)) traits.push('La seconde mineure collée à la tonique assombrit tout');
  if (secAug) traits.push('La seconde augmentée sonne orientale');
  if (sansDemiTon) traits.push('Sans aucun demi-ton : douce, sans frottement');
  if (a(5) && a(6) && a(7)) traits.push('La note bleue, entre la quarte et la quinte, donne la couleur blues');
  else if (a(6) && a(7)) traits.push('La quarte augmentée la rend aérienne, comme suspendue');
  if (!a(7) && a(6)) traits.push('Sans quinte juste : instable, jamais vraiment au repos');
  if (min && !maj && a(11)) traits.push('La sensible (7e majeure) crée une tension qui appelle la tonique');
  if (min && !maj && a(9)) traits.push('La sixte majeure éclaircit ce mineur');
  if (min && !maj && a(8)) traits.push('La sixte mineure ajoute de la mélancolie');
  if (maj && a(10)) traits.push('La septième mineure détend ce majeur : pas de sensible');
  if (maj && a(8)) traits.push('La sixte mineure assombrit ce majeur');
  if (maj && a(11)) traits.push('Lumineuse et stable, avec une sensible qui ramène à la tonique');
  return (analyses[g.id] = { tags, description: [base, ...traits.slice(0, 2)].join('. ') + '.' });
}

export type EtatCase = 'tonique' | 'note' | 'couleur' | 'quart' | 'vide';
/** Les 12 demi-tons à partir de la tonique, pour dessiner l'empreinte d'une gamme. */
export function empreinte(g: Gamme): { etat: EtatCase; texte: string }[] {
  const F = degres(g.formule);
  const DEG12 = ['1', '♭2', '2', '♭3', '3', '4', '♯4', '5', '♭6', '6', '♭7', '7'];
  return Array.from({ length: 12 }, (_, i) => {
    const d = F.find((x) => x.semi === i), q = F.find((x) => x.semi % 1 !== 0 && Math.ceil(x.semi) === i);
    if (i === 0) return { etat: 'tonique', texte: '1' };
    if (d) return { etat: d.alt ? 'couleur' : 'note', texte: d.txt };
    if (q) return { etat: 'quart', texte: q.txt };
    return { etat: 'vide', texte: DEG12[i] };
  });
}

// ---------------------------------------------------------------- armure
export const ORDRE_DIESES = [3, 0, 4, 1, 5, 2, 6];
export const ORDRE_BEMOLS = [6, 2, 5, 1, 4, 0, 3];
export function alterationsArmure(s: number): number[] {
  const t = [0, 0, 0, 0, 0, 0, 0];
  (s > 0 ? ORDRE_DIESES : ORDRE_BEMOLS).slice(0, Math.abs(s)).forEach((l) => { t[l] = s > 0 ? 1 : -1; });
  return t;
}
export interface Armure { s: number; alt: number[]; conseillee: boolean; texte: string }
/** Armure du mineur naturel pour les mineurs classiques, sinon celle qui demande le moins d'altérations accidentelles. */
export function armure(ton: Tonique, g: Gamme): Armure {
  const mineurClassique = ['harmonique', 'melodique', 'nahawand'].includes(g.id);
  const ref = epeler(ton, mineurClassique ? '1 2 b3 4 5 b6 b7' : g.formule);
  let s = 0, meilleur = 99;
  for (let k = 0; k <= 14; k++) {
    const c = k % 2 ? (k + 1) / 2 : -k / 2, t = alterationsArmure(c);
    const e = ref.filter((n) => n.a !== t[n.l]).length;
    if (e < meilleur) { meilleur = e; s = c; }
  }
  const texte = s > 0 ? ORDRE_DIESES.slice(0, s).map((l) => FR[l] + '♯').join(' ') : s < 0 ? ORDRE_BEMOLS.slice(0, -s).map((l) => FR[l] + '♭').join(' ') : 'aucune altération';
  return { s, alt: alterationsArmure(s), conseillee: meilleur > 0 && !mineurClassique, texte };
}

// ---------------------------------------------------------------- accords
export interface Accord { chiffre: string; nom: string; membres: number[]; role?: 'Repos' | 'Préparation' | 'Tension' }
const R = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const QUAL: Record<string, string> = { '4,7': '', '3,7': ' m', '3,6': ' dim', '4,8': ' aug', '4,6': ' ♭5', '3,8': ' m♯5', '2,7': ' sus2', '5,7': ' sus4', '3.5,7': ' neutre', '2,6': ' ♭♭3 ♭5', '5,8': ' sus4 ♯5' };
const SEPT: Record<string, string> = { '4,7,11': ' maj7', '4,7,10': ' 7', '3,7,10': ' m7', '3,7,11': ' m(maj7)', '3,6,10': ' ø7', '3,6,9': ' °7', '4,8,11': ' +maj7', '4,8,10': ' +7' };
const ROLES: Accord['role'][] = ['Repos', 'Préparation', 'Repos', 'Préparation', 'Tension', 'Repos', 'Tension'];
export const estTonale = (g: Gamme) => ['majeur', 'mineur', 'harmonique', 'melodique'].includes(g.id);

/** Accords d'une gamme : tierces superposées pour 7 notes, sinon accords de 3 sons présents dans la gamme. */
export function accordsDe(g: Gamme, notes: Note[], septiemes: boolean): Accord[] {
  const F = degres(g.formule), N = notes.length, res: Accord[] = [];
  const dans = (pc: number) => notes.some((n) => presque(n.pc, mod12(pc)));
  if (N === 7) {
    notes.forEach((n, k) => {
      const iv = (e: number) => mod12(notes[(k + e) % 7].pc - n.pc), t = iv(2), q = iv(4), sp = iv(6);
      let suffixe = QUAL[`${t},${q}`] ?? ' (altéré)';
      if (septiemes) suffixe = SEPT[`${t},${q},${sp}`] ?? suffixe + (({ 11: ' maj7', 10: ' 7', 9: ' 6' } as Record<number, string>)[sp] ?? ' + 7e');
      const majeurA = t >= 3.5 && t !== 3;
      let chiffre = (majeurA ? R[k] : R[k].toLowerCase())
        + (suffixe.includes('dim') || suffixe.includes('°') ? '°' : suffixe.includes('ø') ? 'ø' : suffixe.includes('aug') || suffixe.includes('+') ? '+' : '')
        + (septiemes ? '7' : '');
      if (F[k].alt) chiffre = F[k].txt.replace(/[0-9]/g, '') + chiffre;
      res.push({ chiffre, nom: nomNote(n) + suffixe, membres: (septiemes ? [0, 2, 4, 6] : [0, 2, 4]).map((e) => (k + e) % 7), role: estTonale(g) ? ROLES[k] : undefined });
    });
  } else {
    const TYPES: [number, number, string][] = [[4, 7, ''], [3, 7, ' m'], [5, 7, ' sus4'], [2, 7, ' sus2'], [3, 6, ' dim'], [4, 8, ' aug']];
    const ou = (pc: number) => notes.findIndex((n) => presque(n.pc, mod12(pc)));
    notes.forEach((n, k) => {
      const ty = TYPES.find(([t, q]) => dans(n.pc + t) && dans(n.pc + q));
      if (ty) res.push({ chiffre: F[k].txt, nom: nomNote(n) + ty[2], membres: [k, ou(n.pc + ty[0]), ou(n.pc + ty[1])] });
    });
  }
  return res;
}

// ---------------------------------------------------------------- hauteurs MIDI (fractionnaires pour les quarts de ton)
export const midiTonique = (tonPc: number) => 60 + tonPc - (tonPc > 6 ? 12 : 0);
export function midisGamme(g: Gamme, tonPc: number): number[] {
  const base = midiTonique(tonPc);
  return degres(g.formule).map((d) => base + d.semi).concat([base + 12]);
}
/** Notes d'un accord, de bas en haut, à partir de l'octave 3. */
export function midisAccord(notes: Note[], membres: number[]): number[] {
  const base = midiTonique(notes[0].pc) - 12;
  let prec = -Infinity;
  return membres.map((k) => {
    let m = base + mod12(notes[k].pc - notes[0].pc);
    while (m <= prec) m += 12;
    prec = m;
    return m;
  });
}

// ---------------------------------------------------------------- et ensuite ?
export interface Suggestion { ton: Tonique; gammeId: string; nom: string; detail: string }

/** Gammes à une note près : plus lumineuses (une note monte) ou plus sombres (une note descend). */
export function aUneNotePres(ton: Tonique, g: Gamme): { lumineux: Suggestion[]; sombre: Suggestion[] } {
  const F = degres(g.formule), N = F.length, vus = new Set([cleSemis(F.map((d) => d.semi))]);
  const lumineux: Suggestion[] = [], sombre: Suggestion[] = [];
  CATALOGUE.filter((x) => !sansNomUsuel(x)).sort((a, b) => ordreOrigine(a) - ordreOrigine(b)).forEach((x) => {
    const d = degres(x.formule);
    if (d.length !== N) return;
    const cle = cleSemis(d.map((y) => y.semi));
    if (vus.has(cle)) return;
    const diff = d.map((_, i) => i).filter((i) => d[i].semi !== F[i].semi);
    if (diff.length !== 1) return;
    vus.add(cle);
    const i = diff[0];
    const s = { ton, gammeId: x.id, nom: titreGamme(ton, x), detail: `${d[i].txt} au lieu de ${F[i].txt}` };
    (d[i].semi > F[i].semi ? lumineux : sombre).push(s);
  });
  return { lumineux, sombre };
}

export function transposer(t: Tonique, degresLettre: number, demiTons: number): Tonique {
  const l = (t.l + degresLettre) % 7;
  return { l, a: mod12(PC[t.l] + t.a + demiTons - PC[l] + 6) - 6 };
}

/** Tonalités voisines (pour le majeur et les mineurs). */
export function tonalitesVoisines(ton: Tonique, g: Gamme): Suggestion[] {
  if (!estTonale(g)) return [];
  const mineur = g.id !== 'majeur', m = mineur ? 'mineur' : 'majeur';
  const s = (t: Tonique, id: string, detail: string) => ({ ton: t, gammeId: id, nom: titreGamme(t, gammeDe(id)), detail });
  return [
    s(transposer(ton, 4, 7), m, 'Une quinte au-dessus : 6 notes communes'),
    s(transposer(ton, 3, 5), m, 'Une quinte en dessous : 6 notes communes'),
    mineur ? s(transposer(ton, 2, 3), 'majeur', 'Relatif : les mêmes notes') : s(transposer(ton, 5, 9), 'mineur', 'Relatif : les mêmes notes'),
    s(ton, mineur ? 'majeur' : 'mineur', mineur ? 'Même tonique, en majeur' : 'Même tonique, en mineur'),
  ];
}

/** Mêmes notes, en partant de chaque degré (modes). */
export function modesDe(g: Gamme, notes: Note[]): Suggestion[] {
  const F = degres(g.formule);
  if (F.some((d) => d.alt % 1 !== 0)) return [];
  return notes.slice(1).map((n, j) => {
    const k = j + 1, rot = F.map((d) => d.semi - F[k].semi), trouves = INDEX[cleSemis(rot)] || [];
    const x = trouves.find((y) => g.mere !== undefined && y.mere === g.mere) || trouves[0];
    const id = x ? x.id : `perso:${[...new Set(rot.map(mod12))].sort((a, b) => a - b).join('-')}`;
    const ton = { l: n.l, a: n.a };
    return { ton, gammeId: id, nom: x ? titreGamme(ton, x) : `${NomNote(n)} (sans nom)`, detail: `Mêmes notes, en partant de ${nomNote(n)}` };
  });
}

// ---------------------------------------------------------------- explorateur
export interface Filtres { chroma: boolean; secAug: boolean; quinte: boolean; tierce: 'toutes' | 'majeure' | 'mineure'; sansNomSeul: boolean }
export function explorer(taille: number, f: Filtres): { total: number; gardees: number[][] } {
  const combis: number[][] = [];
  const tirer = (debut: number, ch: number[]) => {
    if (ch.length === taille) { combis.push(ch.slice()); return; }
    for (let x = debut; x <= 11; x++) { ch.push(x); tirer(x + 1, ch); ch.pop(); }
  };
  tirer(1, [0]);
  const gardees = combis.filter((c) => {
    const e = c.map((x, i) => (c[(i + 1) % c.length] - x + 12) % 12 || 12);
    if (f.chroma && e.some((x, i) => x === 1 && e[(i + 1) % e.length] === 1)) return false;
    if (f.secAug && e.includes(3)) return false;
    if (f.quinte && !c.includes(7)) return false;
    if (f.tierce === 'majeure' && !c.includes(4)) return false;
    if (f.tierce === 'mineure' && !(c.includes(3) && !c.includes(4))) return false;
    if (f.sansNomSeul && INDEX[cleSemis(c)]) return false;
    return true;
  });
  return { total: combis.length, gardees };
}

// ---------------------------------------------------------------- reconnaissance
export interface Resultat { g: Gamme; t: number; courante: boolean }
/** Gammes nommées (sur les 12 toniques) qui contiennent toutes les notes choisies. */
export function reconnaitre(selection: number[]): Resultat[] {
  const res: (Resultat & { cle: number[] })[] = [], vus = new Set<string>();
  CATALOGUE.forEach((g) => {
    if (sansNomUsuel(g)) return;
    const d = degres(g.formule);
    if (d.some((x) => x.alt % 1 !== 0)) return;
    for (let t = 0; t < 12; t++) {
      const set = new Set(d.map((x) => mod12(x.semi + t)));
      const cle = `${t}:${[...set].sort((a, b) => a - b).join(',')}`;
      if (selection.every((p) => set.has(p)) && !vus.has(cle)) {
        vus.add(cle);
        const ess = ESSENTIELLES.indexOf(g.id);
        res.push({ g, t, courante: ess >= 0, cle: [selection.includes(t) ? 0 : 1, ess < 0 ? 99 : ess, ordreOrigine(g), d.length] });
      }
    }
  });
  res.sort((a, b) => { for (let i = 0; i < a.cle.length; i++) if (a.cle[i] !== b.cle[i]) return a.cle[i] - b.cle[i]; return 0; });
  return res.map(({ g, t, courante }) => ({ g, t, courante }));
}

// ---------------------------------------------------------------- progression : accords communs entre deux tonalités
export interface AccordAbsolu { nom: string; chiffre: string; pcs: number[]; midis: number[]; role?: string }
export function accordsAbsolus(ton: Tonique, g: Gamme, septiemes = false): AccordAbsolu[] {
  const notes = epeler(ton, g.formule);
  return accordsDe(g, notes, septiemes).map((a) => ({ nom: a.nom, chiffre: a.chiffre, role: a.role, pcs: a.membres.map((k) => notes[k].pc), midis: midisAccord(notes, a.membres) }));
}
const memesNotes = (a: number[], b: number[]) => a.length === b.length && cleSemis(a) === cleSemis(b);

export interface Modulation { vers: string; detail: string; pivots: { nom: string; ici: string; la: string }[]; chemin: AccordAbsolu[] }
/** Pour chaque tonalité voisine : accords pivots (présents dans les deux) et un chemin type pivot → V7 → I. */
export function modulations(ton: Tonique, g: Gamme): Modulation[] {
  if (!estTonale(g)) return [];
  const ici = accordsAbsolus(ton, g);
  return tonalitesVoisines(ton, g).map((v) => {
    const cible = gammeDe(v.gammeId);
    const la = accordsAbsolus(v.ton, cible);
    // en mineur, la dominante vient du mineur harmonique
    const dominante = accordsAbsolus(v.ton, cible.id === 'mineur' ? gammeDe('harmonique') : cible, true)[4];
    const pivots = ici.flatMap((a) => { const b = la.find((x) => memesNotes(x.pcs, a.pcs)); return b ? [{ nom: a.nom, ici: a.chiffre, la: b.chiffre, a }] : []; });
    const pivot = pivots.find((p) => !['I', 'i'].includes(p.ici) && !['I', 'i'].includes(p.la)) || pivots[0];
    const chemin = [pivot?.a, dominante, la[0]].filter((x): x is AccordAbsolu => !!x);
    return { vers: v.nom, detail: v.detail, pivots: pivots.slice(0, 4).map(({ nom, ici: i, la: l }) => ({ nom, ici: i, la: l })), chemin };
  });
}

/** Suites possibles après un accord (fonctions tonales, ou notes communes pour les autres gammes). */
export function suites(accords: AccordAbsolu[], indexAccord: number, tonale: boolean): { accord: AccordAbsolu; raison: string }[] {
  const a = accords[indexAccord];
  if (!a) return [];
  if (tonale && accords.length === 7) {
    const k = indexAccord;
    const REGLES: Record<number, [number, string][]> = {
      0: [[3, 'vers la préparation (IV)'], [4, 'directement vers la tension (V)'], [5, 'glissement vers le relatif (VI)']],
      1: [[4, 'ii puis V : la préparation la plus classique'], [6, 'vers la sensible']],
      2: [[5, 'enchaînement par quintes'], [3, 'vers la préparation']],
      3: [[4, 'IV puis V : cadence'], [0, 'cadence plagale (retour doux au repos)'], [1, 'reste dans la préparation']],
      4: [[0, 'cadence parfaite : la tension se résout'], [5, 'cadence rompue : on évite le repos attendu']],
      5: [[1, 'vers la préparation (ii)'], [3, 'vers la préparation (IV)'], [4, 'vers la tension']],
      6: [[0, 'la sensible se résout sur la tonique'], [2, 'enchaînement par quintes']],
    };
    return (REGLES[k] || []).map(([i, raison]) => ({ accord: accords[i], raison }));
  }
  return accords
    .map((b, i) => ({ b, i, communes: b.pcs.filter((p) => a.pcs.some((q) => presque(p, q))).length }))
    .filter(({ i, communes }) => i !== indexAccord && communes >= 1)
    .sort((x, y) => y.communes - x.communes)
    .slice(0, 3)
    .map(({ b, communes }) => ({ accord: b, raison: `${communes} note${communes > 1 ? 's' : ''} en commun : enchaînement fluide` }));
}
