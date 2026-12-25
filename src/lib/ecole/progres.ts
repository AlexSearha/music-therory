// Suivi des progrès : réussite par type d'exercice, niveau qui monte ou descend, choix du prochain exercice.
import { questionOreille, TYPES_OREILLE, type TypeOreille } from './oreille';
import { questionOrchestre, TYPES_ORCHESTRE, type TypeOrchestre } from './orchestre';
import type { Question } from './commun';

export interface Stat { essais: number; reussis: number; recents: number[]; niveau: number }
export type Stats = Record<string, Stat>;
export const NIVEAU_MAX: Record<string, number> = { resolutions: 2, cadences: 3, fonctions: 3, couleurs: 2, 'modulation-procede': 2, 'modulation-destination': 2, tessiture: 2, intrus: 2, transposition: 2, erreur: 2 };
export const statVide = (): Stat => ({ essais: 0, reussis: 0, recents: [], niveau: 1 });

/** Enregistre une réponse ; le niveau monte après 7 bonnes sur 8, redescend après 2 bonnes sur 6. */
export function noter(stats: Stats, type: string, juste: boolean): { stats: Stats; message?: string } {
  const s = { ...(stats[type] ?? statVide()) };
  s.essais += 1; s.reussis += juste ? 1 : 0;
  s.recents = [...s.recents, juste ? 1 : 0].slice(-12);
  let message: string | undefined;
  const derniers = (n: number) => s.recents.slice(-n);
  if (s.recents.length >= 8 && derniers(8).reduce((a, b) => a + b, 0) >= 7 && s.niveau < (NIVEAU_MAX[type] ?? 2)) {
    s.niveau += 1; s.recents = []; message = `Niveau ${s.niveau} débloqué`;
  } else if (s.recents.length >= 6 && derniers(6).reduce((a, b) => a + b, 0) <= 2 && s.niveau > 1) {
    s.niveau -= 1; s.recents = []; message = `On revient au niveau ${s.niveau} un moment`;
  }
  return { stats: { ...stats, [type]: s }, message };
}

/** Taux de réussite récent (ou global s'il y a peu de réponses récentes). */
export const taux = (s?: Stat) => (!s || !s.essais ? null : s.recents.length >= 4 ? s.recents.reduce((a, b) => a + b, 0) / s.recents.length : s.reussis / s.essais);

/** Prochain type : les points faibles reviennent plus souvent, sans jamais exclure les autres. */
export function choisirType(types: string[], stats: Stats, precedent?: string): string {
  const poids = types.map((t) => {
    const r = taux(stats[t]);
    return (r === null ? 1 : 1.3 - r) * (t === precedent && types.length > 1 ? 0.5 : 1);
  });
  let x = Math.random() * poids.reduce((a, b) => a + b, 0);
  for (let i = 0; i < types.length; i++) { x -= poids[i]; if (x <= 0) return types[i]; }
  return types[types.length - 1];
}

export function genererQuestion(type: string, niveau: number): Question {
  return TYPES_OREILLE.some((t) => t.id === type) ? questionOreille(type as TypeOreille, niveau) : questionOrchestre(type as TypeOrchestre, niveau);
}
export { TYPES_OREILLE, TYPES_ORCHESTRE };
