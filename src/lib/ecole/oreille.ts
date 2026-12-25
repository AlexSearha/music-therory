// Exercices d'oreille : cadences, fonctions, couleurs, modulations. Tout est tiré au hasard et voicé par le moteur.
import {
  acc, chiffrer, conduire, degre, diatoniques, distanceQuintes, dominante7, modulations, napolitaine, nomAccord, nomTon,
  palette, pcT, sixteAllemande, tonDe, tonique, TOUS_LES_TONS, type Accord, type Ton,
} from '../theorie/harmonie';
import { melanger, tirer, type Question } from './commun';
import { RELATIONS, reseauTon, type TypeRelation } from '../theorie/reseau';

export type TypeOreille = 'cadences' | 'fonctions' | 'couleurs' | 'resolutions' | 'modulation-procede' | 'modulation-destination';
export const TYPES_OREILLE: { id: TypeOreille; nom: string; aide: string }[] = [
  { id: 'cadences', nom: 'Cadences', aide: 'Comment la phrase se termine' },
  { id: 'fonctions', nom: 'Fonctions', aide: 'Retrouver le degré d’un accord' },
  { id: 'couleurs', nom: 'Couleurs', aide: 'L’accord hors de la gamme' },
  { id: 'resolutions', nom: 'Résolutions', aide: 'Quel chemin du réseau tu entends' },
  { id: 'modulation-procede', nom: 'Modulations : procédé', aide: 'Comment on change de tonalité' },
  { id: 'modulation-destination', nom: 'Modulations : destination', aide: 'Vers quelle tonalité' },
];

const midis = (accords: Accord[]) => conduire(accords).map((v) => v.map((n) => n.midi));
const tonAuHasard = (niveau: number): Ton => tirer(TOUS_LES_TONS.filter((t) => niveau > 1 || t.mode === 'majeur'));

function cadence(niveau: number): Question {
  const ton = tonAuHasard(niveau), I = tonique(ton), V7 = dominante7(ton), maj = ton.mode === 'majeur';
  const IV = diatoniques(ton)[3], ii = diatoniques(ton)[1], vi = diatoniques(ton)[5];
  const pre = maj ? tirer([IV, ii]) : IV;
  const types: { id: string; texte: string; accords: Accord[]; detail: string }[] = [
    { id: 'parfaite', texte: 'Parfaite', accords: [I, pre, V7, I], detail: 'V(7) → I : la dominante se résout sur la tonique, la phrase est close.' },
    { id: 'plagale', texte: 'Plagale', accords: [I, vi, IV, I], detail: 'IV → I : la « cadence amen », plus douce, sans sensible.' },
    { id: 'rompue', texte: 'Rompue', accords: [I, pre, V7, vi], detail: `V7 → ${chiffrer(vi, ton)} : la dominante promet la tonique et dévie sur le VIe degré.` },
    { id: 'demi', texte: 'Demi-cadence', accords: [I, vi, pre, acc(degre(ton, 4), 'M')], detail: 'La phrase s’arrête sur la dominante : suspendue, elle appelle une suite.' },
  ];
  if (niveau >= 2) types.push({ id: 'napolitaine', texte: 'Parfaite, préparée par la napolitaine', accords: [I, napolitaine(ton), V7, I], detail: '♭II6 → V7 → I : la napolitaine assombrit la préparation de la cadence parfaite.' });
  if (niveau >= 3) {
    types.push({ id: 'allemande', texte: 'Parfaite, préparée par la sixte allemande', accords: [I, sixteAllemande(ton), { ...I, basse: 2 }, V7, I], detail: '+6 → I6/4 → V7 → I : les voix extrêmes de la sixte s’écartent vers la dominante.' });
    if (!maj) types.push({ id: 'picarde', texte: 'Parfaite, avec tierce picarde', accords: [I, IV, V7, acc(ton.t, 'M')], detail: 'La pièce en mineur se termine sur l’accord majeur : la lumière au dernier moment.' });
  }
  const bon = tirer(types);
  return {
    type: 'cadences', consigne: 'Quelle cadence termine la phrase ?', contexte: `En ${nomTon(ton).toLowerCase()}`,
    options: types.map(({ id, texte }) => ({ id, texte })), bonnes: [bon.id],
    explication: `${bon.texte} : ${bon.accords.map(nomAccord).join(' → ')}. ${bon.detail}`,
    ecoute: midis(bon.accords), reference: midis([I])[0],
  };
}

function fonctions(niveau: number): Question {
  const ton = tonAuHasard(niveau), D = diatoniques(ton), I = tonique(ton);
  let pool: Accord[] = [D[1], D[3], dominante7(ton), D[5]];
  if (niveau >= 2) pool = [...pool, D[2], acc(degre(ton, 4), 'M'), D[6]];
  if (niveau >= 3) pool = [...pool, acc(degre(ton, 1), '7'), ton.mode === 'majeur' ? acc(degre(ton, 3), 'm') : acc(degre(ton, 3), 'M'), acc(degre(ton, 5, ton.mode === 'majeur' ? -1 : 0), 'M')];
  const suite: Accord[] = [I];
  while (suite.length < 4) {
    const a = tirer(pool);
    if (nomAccord(a) !== nomAccord(suite[suite.length - 1])) suite.push(a);
  }
  const k = 1 + Math.floor(Math.random() * 3);
  const bon = chiffrer(suite[k], ton);
  const autres = melanger([...new Set(pool.map((a) => chiffrer(a, ton)).filter((c) => c !== bon))]).slice(0, 3);
  const options = melanger([bon, ...autres]).map((c) => ({ id: c, texte: c }));
  const v = midis(suite);
  return {
    type: 'fonctions', consigne: `Quel est le degré du ${['', '2e', '3e', '4e'][k]} accord ?`, contexte: `En ${nomTon(ton).toLowerCase()} · le 1er accord est la tonique`,
    options, bonnes: [bon], cible: k,
    explication: `La suite était ${suite.map((a) => `${nomAccord(a)} (${chiffrer(a, ton)})`).join(' → ')}. Le ${['', '2e', '3e', '4e'][k]} accord, ${nomAccord(suite[k])}, est le ${bon}.`,
    ecoute: v, reference: v[0],
  };
}

const TYPE_COULEUR: Record<string, string> = { dorien: 'modal', VII: 'modal', picarde: 'modal', eolien: 'modal', iv: 'modal', bVI: 'modal', bVII: 'modal', bIII: 'modal', napolitaine: 'napolitaine', allemande: 'allemande', dim7: 'dim7', VdeV: 'secondaire' };
const NOMS_COULEUR: Record<string, string> = { modal: 'Emprunt modal', napolitaine: 'Napolitaine', allemande: 'Sixte allemande', dim7: 'Septième diminuée', secondaire: 'Dominante secondaire', mediante: 'Médiante chromatique' };

function couleurs(niveau: number): Question {
  const ton = tonAuHasard(niveau);
  const toutes = palette(ton).flatMap((f) => f.couleurs).filter((c) => TYPE_COULEUR[c.id] || c.id.startsWith('med-'));
  const permis = niveau >= 2 ? Object.keys(NOMS_COULEUR) : ['modal', 'napolitaine', 'dim7', 'mediante'];
  const choix = tirer(toutes.filter((c) => permis.includes(TYPE_COULEUR[c.id] ?? 'mediante')));
  const bon = TYPE_COULEUR[choix.id] ?? 'mediante';
  return {
    type: 'couleurs', consigne: 'De quel type est l’accord coloré ?', contexte: `En ${nomTon(ton).toLowerCase()}`,
    options: permis.map((id) => ({ id, texte: NOMS_COULEUR[id] })), bonnes: [bon],
    explication: `${choix.phrase.map(nomAccord).join(' → ')} : ${choix.nom} (${choix.chiffre}), ${NOMS_COULEUR[bon].toLowerCase()}. ${choix.texte}`,
    ecoute: midis(choix.phrase), reference: midis([tonique(ton)])[0],
    voir: { vue: 'palette', libelle: 'Voir dans la palette' },
  };
}

const PROCEDES: Record<string, string> = { 'Accord pivot': 'Accord pivot', Enharmonique: 'Enharmonie (7e diminuée ou sixte allemande)', 'Note commune': 'Note commune', Dominante: 'Dominante attaquée directement', Directe: 'Coupure franche' };

function modulationProcede(niveau: number): Question {
  const A = tonAuHasard(niveau);
  let B = A, chemins: ReturnType<typeof modulations> = [];
  while (!chemins.length) { B = tirer(TOUS_LES_TONS); chemins = modulations(A, B); }
  const types = Object.keys(PROCEDES).filter((t) => niveau >= 2 || t !== 'Note commune');
  const c = tirer(chemins.filter((x) => types.includes(x.type)));
  return {
    type: 'modulation-procede', consigne: 'Par quel procédé la musique change-t-elle de tonalité ?', contexte: `De ${nomTon(A).toLowerCase()} à ${nomTon(B).toLowerCase()}`,
    options: types.map((t) => ({ id: t, texte: PROCEDES[t] })), bonnes: [c.type],
    explication: `${c.nom} : ${c.etapes.map((e) => e.nom).join(' → ')}. ${c.explication}`,
    ecoute: midis(c.etapes.map((e) => e.a)), reference: midis([tonique(A)])[0],
    voir: { vue: 'modulations', libelle: 'Voir dans Modulations' },
  };
}

function modulationDestination(niveau: number): Question {
  const A = tonAuHasard(niveau), pc = pcT(A.t);
  const relatif: Ton = A.mode === 'majeur' ? tonDe(pc + 9, 'mineur') : tonDe(pc + 3, 'majeur');
  const dest: Record<string, Ton> = { dominante: tonDe(pc + 7, A.mode), 'sous-dominante': tonDe(pc + 5, A.mode), relatif, homonyme: tonDe(pc, A.mode === 'majeur' ? 'mineur' : 'majeur') };
  const noms: Record<string, string> = { dominante: 'Vers la dominante', 'sous-dominante': 'Vers la sous-dominante', relatif: 'Vers le relatif', homonyme: 'Vers l’homonyme (même tonique, autre mode)', eloignee: 'Vers une tonalité éloignée' };
  const ids = niveau >= 2 ? Object.keys(noms) : ['dominante', 'sous-dominante', 'relatif', 'homonyme'];
  const bon = tirer(ids);
  const B = bon === 'eloignee' ? tirer(TOUS_LES_TONS.filter((t) => distanceQuintes(A, t) >= 3 && !Object.values(dest).some((d) => nomTon(d) === nomTon(t)))) : dest[bon];
  const chemins = modulations(A, B);
  const c = chemins.find((x) => x.type === 'Dominante') ?? chemins.find((x) => x.type === 'Accord pivot') ?? chemins[0];
  return {
    type: 'modulation-destination', consigne: 'Vers quelle tonalité la musique part-elle ?', contexte: `Départ : ${nomTon(A).toLowerCase()}`,
    options: ids.map((id) => ({ id, texte: noms[id] })), bonnes: [bon],
    explication: `On arrive en ${nomTon(B).toLowerCase()} (${noms[bon].replace('Vers ', '').replace('l’', '')}) : ${c.etapes.map((e) => e.nom).join(' → ')}. ${c.resume}`,
    ecoute: midis(c.etapes.map((e) => e.a)), reference: midis([tonique(A)])[0],
    voir: { vue: 'modulations', libelle: 'Voir dans Modulations' },
  };
}

/** Une flèche du réseau, entendue dans une phrase : tonique, accord de départ, accord d'arrivée. */
function resolutions(niveau: number): Question {
  const permis: TypeRelation[] = niveau >= 2 ? ['dominante', 'rompue', 'diminue', 'augmente', 'tritonique', 'plagale', 'emprunt']
    : ['dominante', 'rompue', 'diminue', 'plagale'];
  const ton = tonAuHasard(niveau);
  const { noeuds, aretes } = reseauTon(ton, false);
  const I = tonique(ton);
  const nom = (id: string) => noeuds.find((n) => n.id === id)!;
  // une flèche dont la paire d'accords n'a qu'un seul sens possible, et qui ne part pas de la tonique
  const candidates = aretes.filter((e) => permis.includes(e.type) && nomAccord(nom(e.de).a) !== nomAccord(I)
    && aretes.filter((x) => x.de === e.de && x.vers === e.vers).length === 1);
  const parType = permis.filter((t) => candidates.some((e) => e.type === t));
  const type = tirer(parType);
  const e = tirer(candidates.filter((x) => x.type === type));
  const X = nom(e.de).a, Y = nom(e.vers).a;
  const phrase: Accord[] = nomAccord(Y) === nomAccord(I) ? [I, diatoniques(ton)[5], X, Y] : [I, X, Y];
  const libelles = Object.fromEntries(RELATIONS.map((r) => [r.id, r.nom]));
  return {
    type: 'resolutions', consigne: 'Quel enchaînement entends-tu à la fin ?', contexte: `En ${nomTon(ton).toLowerCase()} · le 1er accord est la tonique`,
    options: parType.map((id) => ({ id, texte: libelles[id] })), bonnes: [e.type],
    explication: `${phrase.map(nomAccord).join(' → ')}. ${nomAccord(X)} → ${nomAccord(Y)} : ${e.libelle}.`,
    ecoute: midis(phrase), reference: midis([I])[0],
    voir: { vue: 'reseau', libelle: 'Voir dans le réseau' },
  };
}

export function questionOreille(type: TypeOreille, niveau: number): Question {
  switch (type) {
    case 'resolutions': return resolutions(niveau);
    case 'cadences': return cadence(niveau);
    case 'fonctions': return fonctions(niveau);
    case 'couleurs': return couleurs(niveau);
    case 'modulation-procede': return modulationProcede(niveau);
    default: return modulationDestination(niveau);
  }
}
