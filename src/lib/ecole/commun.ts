// Outils communs aux exercices de l'École : hauteurs avec octave, tirage au sort, format des questions.
import { PC, mod12, nomNote, type Tonique } from '../theorie/moteur';

/** Note épelée avec son octave (notation internationale : do4 = do central). */
export interface Hauteur { l: number; a: number; o: number }
export const midiDe = (h: Hauteur) => 12 * (h.o + 1) + PC[h.l] + h.a;
export const nomH = (h: Hauteur) => `${nomNote(h)}${h.o}`;
export function hauteurDe(t: Tonique, midi: number): Hauteur {
  return { l: t.l, a: t.a, o: Math.round((midi - PC[t.l] - t.a) / 12) - 1 };
}
/** Transpose en gardant l'orthographe : `lettres` pas de lettre et `demiTons` demi-tons (négatifs vers le grave). */
export function transposerH(h: Hauteur, lettres: number, demiTons: number): Hauteur {
  const brut = h.l + lettres, o = h.o + Math.floor(brut / 7), l = ((brut % 7) + 7) % 7;
  const cible = midiDe(h) + demiTons;
  return { l, a: cible - (12 * (o + 1) + PC[l]), o };
}
/** Orthographe simple d'une hauteur MIDI (dièses ou bémols). */
export function hauteurMidi(midi: number, bemols = false): Hauteur {
  const D: [number, number][] = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0]];
  const B: [number, number][] = [[0, 0], [1, -1], [1, 0], [2, -1], [2, 0], [3, 0], [4, -1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]];
  const [l, a] = (bemols ? B : D)[mod12(midi)];
  return { l, a, o: Math.floor(midi / 12) - 1 };
}

export const hasard = (n: number) => Math.floor(Math.random() * n);
export const tirer = <T,>(x: T[]): T => x[hasard(x.length)];
export function melanger<T>(x: T[]): T[] {
  const r = [...x];
  for (let i = r.length - 1; i > 0; i--) { const j = hasard(i + 1); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}

export type Cle = 'sol' | 'fa' | 'ut3' | 'ut4';
export interface Option { id: string; texte: string }
/** Une question prête à afficher : de quoi l'écouter ou la lire, les réponses possibles, et l'explication. */
export interface Question {
  type: string;
  consigne: string;
  contexte?: string;
  options: Option[];
  bonnes: string[];
  explication: string;
  ecoute?: number[][];            // accords (MIDI) à jouer, dans l'ordre
  cible?: number;                 // index de l'accord demandé (pour l'écouter seul, ou le jouer au clavier)
  reference?: number[];           // accord de tonique pour se repérer
  portee?: { cle: Cle; notes: Hauteur[]; accord?: boolean; legende?: string };
  conducteur?: { id: string; instrument: string; reel: string; ecrit: string; nuance: string }[];
  voir?: { vue: 'modulations' | 'palette' | 'reseau'; libelle: string };
}
