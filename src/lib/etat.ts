// État de l'application, gardé dans le navigateur entre deux visites.
import { useEffect, useState } from 'react';
import type { AccordAbsolu, Tonique } from './theorie/moteur';
import type { Accord, Ton } from './theorie/harmonie';
import { RELATIONS_PAR_DEFAUT, type TypeRelation } from './theorie/reseau';

export type Vue = 'gammes' | 'notes' | 'progression' | 'modulations' | 'palette' | 'clavier' | 'reseau' | 'ecole';

/** Le réseau des accords : une tonalité ou les 12, ce qui est affiché, et le chemin en cours. */
export interface EtatReseau { vue: 'ton' | 'tout'; ton: Ton; mode: 'explorer' | 'chemin'; filtres: TypeRelation[]; enrichis: boolean; chemin: Accord[]; choisi: string | null }
export type ModeSuggestions = 'affiche' | 'apres' | 'masque';

/** L'École : onglet ouvert, types d'exercices choisis, progrès. */
export interface EtatEcole { onglet: 'oreille' | 'orchestre'; typesOreille: string[]; typesOrchestre: string[]; stats: Record<string, { essais: number; reussis: number; recents: number[]; niveau: number }> }

/** Une idée gardée : une suite d'accords avec leurs voicings exacts. */
export interface ElementCarnet { id: string; titre: string; detail: string; date: number; accords: { nom: string; midis: number[] }[] }

export interface Etat {
  vue: Vue;
  ton: Tonique;
  gammeId: string;
  accord: number;
  septiemes: boolean;
  dieses: boolean;
  selection: number[];
  progression: (AccordAbsolu | null)[];
  mesure: number;
  // atelier d'harmonie
  modDe: Ton;
  modVers: Ton;
  modChemin: string;
  modFiltre: string;
  palTon: Ton;
  palChoix: string;
  clavierTon: Ton | null;          // null = devinée
  clavierSuggestions: ModeSuggestions;
  clavierSon: boolean;
  carnet: ElementCarnet[];
  ecole: EtatEcole;
  reseau: EtatReseau;
}

const DEFAUT: Etat = {
  vue: 'gammes', ton: { l: 1, a: 0 }, gammeId: 'mineur', accord: 0, septiemes: false, dieses: false,
  selection: [], progression: Array(8).fill(null), mesure: 0,
  modDe: { t: { l: 1, a: 0 }, mode: 'mineur' }, modVers: { t: { l: 3, a: 1 }, mode: 'mineur' }, modChemin: '', modFiltre: 'tous',
  palTon: { t: { l: 1, a: 0 }, mode: 'mineur' }, palChoix: 'napolitaine',
  clavierTon: null, clavierSuggestions: 'affiche', clavierSon: false, carnet: [],
  reseau: { vue: 'ton', ton: { t: { l: 0, a: 0 }, mode: 'majeur' }, mode: 'explorer', filtres: RELATIONS_PAR_DEFAUT, enrichis: false, chemin: [], choisi: null },
  ecole: { onglet: 'oreille', typesOreille: ['cadences', 'fonctions', 'couleurs', 'resolutions', 'modulation-procede', 'modulation-destination'], typesOrchestre: ['tessiture', 'intrus', 'transposition', 'erreur'], stats: {} },
};
const CLE = 'quintes:etat:v1';

function charger(): Etat {
  try {
    const brut = localStorage.getItem(CLE);
    if (brut) {
      const e = { ...DEFAUT, ...JSON.parse(brut) } as Etat;
      e.reseau = { ...DEFAUT.reseau, ...e.reseau };
      return e;
    }
  } catch { /* stockage indisponible : on repart du défaut */ }
  return DEFAUT;
}

export function useEtat(): [Etat, (modifs: Partial<Etat>) => void] {
  const [etat, setEtat] = useState<Etat>(charger);
  useEffect(() => {
    try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch { /* stockage indisponible */ }
  }, [etat]);
  return [etat, (modifs) => setEtat((e) => ({ ...e, ...modifs }))];
}
