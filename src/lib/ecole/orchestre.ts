// Entraîneur d'orchestration : tessitures, transpositions, et passages où une faute s'est glissée.
// Les tessitures (en sons réels, MIDI) sont les repères usuels des traités ; tes banques de sons peuvent aller un peu plus loin.
import { conduire, diatoniques, dominante7, nomAccord, nomTon, TOUS_LES_TONS, type Ton } from '../theorie/harmonie';
import { hauteurDe, hauteurMidi, melanger, midiDe, nomH, tirer, transposerH, type Cle, type Hauteur, type Question } from './commun';

export interface Registre { jusqua: number; nom: string; caractere: string }
export interface Instrument {
  id: string; nom: string; famille: 'bois' | 'cuivres' | 'cordes' | 'voix'; cle: Cle;
  transpo?: { lettres: number; demiTons: number; nom: string };    // écrit = réel + transposition
  min: number; max: number; confMin: number; confMax: number; registres: Registre[];
}

const R = (jusqua: number, nom: string, caractere: string): Registre => ({ jusqua, nom, caractere });
export const INSTRUMENTS: Instrument[] = [
  { id: 'piccolo', nom: 'Piccolo', famille: 'bois', cle: 'sol', transpo: { lettres: -7, demiTons: -12, nom: 'sonne une octave au-dessus de l’écrit' }, min: 74, max: 108, confMin: 74, confMax: 103, registres: [R(83, 'grave', 'faible, peu utilisé'), R(96, 'médium', 'clair et vif'), R(127, 'aigu', 'perçant, traverse tout l’orchestre')] },
  { id: 'flute', nom: 'Flûte', famille: 'bois', cle: 'sol', min: 60, max: 96, confMin: 62, confMax: 91, registres: [R(67, 'grave', 'doux, voilé, vite couvert'), R(83, 'médium', 'chantant, souple'), R(127, 'aigu', 'brillant, perçant, difficile piano')] },
  { id: 'hautbois', nom: 'Hautbois', famille: 'bois', cle: 'sol', min: 58, max: 93, confMin: 60, confMax: 88, registres: [R(62, 'grave', 'rauque, difficile pianissimo'), R(81, 'médium', 'le plus expressif, pénétrant'), R(127, 'aigu', 'mince, pincé')] },
  { id: 'coranglais', nom: 'Cor anglais (en fa)', famille: 'bois', cle: 'sol', transpo: { lettres: 4, demiTons: 7, nom: 'sonne une quinte plus bas que l’écrit' }, min: 52, max: 84, confMin: 53, confMax: 79, registres: [R(64, 'grave', 'sombre, chaud'), R(76, 'médium', 'mélancolique, le registre idéal'), R(127, 'aigu', 'plus pauvre')] },
  { id: 'clarinette', nom: 'Clarinette en si♭', famille: 'bois', cle: 'sol', transpo: { lettres: 1, demiTons: 2, nom: 'sonne une seconde majeure plus bas que l’écrit' }, min: 50, max: 94, confMin: 50, confMax: 86, registres: [R(65, 'chalumeau', 'sombre, plein, velouté'), R(68, 'gorge', 'plus terne, moins timbré'), R(82, 'clairon', 'clair, brillant'), R(127, 'suraigu', 'strident')] },
  { id: 'basson', nom: 'Basson', famille: 'bois', cle: 'fa', min: 34, max: 76, confMin: 36, confMax: 70, registres: [R(47, 'grave', 'ronflant, puissant'), R(62, 'médium', 'rond, polyvalent'), R(127, 'aigu', 'plaintif, tendu (le début du Sacre)')] },
  { id: 'cor', nom: 'Cor en fa', famille: 'cuivres', cle: 'sol', transpo: { lettres: 4, demiTons: 7, nom: 'sonne une quinte plus bas que l’écrit' }, min: 35, max: 77, confMin: 41, confMax: 72, registres: [R(52, 'grave', 'rond mais lent à parler'), R(67, 'médium', 'noble, chaud'), R(127, 'aigu', 'héroïque, tendu, risqué')] },
  { id: 'trompette', nom: 'Trompette en si♭', famille: 'cuivres', cle: 'sol', transpo: { lettres: 1, demiTons: 2, nom: 'sonne une seconde majeure plus bas que l’écrit' }, min: 52, max: 84, confMin: 55, confMax: 79, registres: [R(59, 'grave', 'voilé'), R(76, 'médium', 'franc, brillant'), R(127, 'aigu', 'éclatant, fatigant')] },
  { id: 'trombone', nom: 'Trombone ténor', famille: 'cuivres', cle: 'fa', min: 40, max: 77, confMin: 40, confMax: 70, registres: [R(52, 'grave', 'lourd, solennel'), R(64, 'médium', 'puissant, chantant'), R(127, 'aigu', 'tendu, héroïque')] },
  { id: 'tromboneb', nom: 'Trombone basse', famille: 'cuivres', cle: 'fa', min: 34, max: 70, confMin: 34, confMax: 65, registres: [R(45, 'grave', 'massif, menaçant'), R(127, 'médium', 'plein')] },
  { id: 'tuba', nom: 'Tuba', famille: 'cuivres', cle: 'fa', min: 26, max: 65, confMin: 29, confMax: 58, registres: [R(40, 'grave', 'fondation profonde'), R(127, 'médium et aigu', 'chantant, plus rare')] },
  { id: 'violon', nom: 'Violon', famille: 'cordes', cle: 'sol', min: 55, max: 103, confMin: 55, confMax: 93, registres: [R(61, 'corde de sol', 'chaud, sombre'), R(75, 'cordes de ré et la', 'chantant'), R(88, 'corde de mi', 'brillant'), R(127, 'suraigu', 'fin, tendu')] },
  { id: 'alto', nom: 'Alto', famille: 'cordes', cle: 'ut3', min: 48, max: 88, confMin: 48, confMax: 81, registres: [R(54, 'corde de do', 'sombre, voilé'), R(69, 'médium', 'chaud, un peu nasal'), R(127, 'aigu', 'tendu, expressif')] },
  { id: 'violoncelle', nom: 'Violoncelle', famille: 'cordes', cle: 'fa', min: 36, max: 84, confMin: 36, confMax: 76, registres: [R(49, 'grave', 'profond'), R(68, 'ténor (corde de la)', 'chantant, lyrique'), R(127, 'aigu', 'intense')] },
  { id: 'contrebasse', nom: 'Contrebasse', famille: 'cordes', cle: 'fa', transpo: { lettres: 7, demiTons: 12, nom: 'sonne une octave plus bas que l’écrit' }, min: 28, max: 67, confMin: 28, confMax: 55, registres: [R(40, 'grave', 'le fondement de l’orchestre'), R(127, 'aigu', 'rare, réservé aux solistes')] },
  { id: 'soprano', nom: 'Sopranos', famille: 'voix', cle: 'sol', min: 60, max: 81, confMin: 62, confMax: 79, registres: [R(67, 'grave', 'peu de projection'), R(76, 'médium', 'rond, porteur'), R(127, 'aigu', 'lumineux, intense')] },
  { id: 'altov', nom: 'Altos (voix)', famille: 'voix', cle: 'sol', min: 53, max: 74, confMin: 55, confMax: 72, registres: [R(60, 'grave', 'sombre, chaleureux'), R(127, 'aigu', 'tendu')] },
  { id: 'tenor', nom: 'Ténors', famille: 'voix', cle: 'sol', transpo: { lettres: 7, demiTons: 12, nom: 'clé de sol octaviée : sonne une octave plus bas que l’écrit' }, min: 48, max: 69, confMin: 50, confMax: 67, registres: [R(57, 'grave', 'peu sonore'), R(64, 'médium', 'chaud'), R(127, 'aigu', 'éclatant, héroïque')] },
  { id: 'basse', nom: 'Basses', famille: 'voix', cle: 'fa', min: 40, max: 64, confMin: 41, confMax: 62, registres: [R(48, 'grave', 'profond, sombre'), R(127, 'médium et aigu', 'plein, puissant')] },
];
export const instrument = (id: string) => INSTRUMENTS.find((i) => i.id === id)!;
export const zone = (i: Instrument, m: number) => (m < i.min || m > i.max ? 'hors' : m < i.confMin || m > i.confMax ? 'extreme' : 'confortable');
export const registreDe = (i: Instrument, m: number) => i.registres.find((r) => m <= r.jusqua) ?? i.registres[i.registres.length - 1];
export const ecrit = (i: Instrument, h: Hauteur) => (i.transpo ? transposerH(h, i.transpo.lettres, i.transpo.demiTons) : h);
const nomMidi = (m: number) => nomH(hauteurMidi(m, true));
const plage = (i: Instrument) => `${nomMidi(i.min)} à ${nomMidi(i.max)}, à l’aise de ${nomMidi(i.confMin)} à ${nomMidi(i.confMax)} (sons réels)`;

export type TypeOrchestre = 'tessiture' | 'intrus' | 'transposition' | 'erreur';
export const TYPES_ORCHESTRE: { id: TypeOrchestre; nom: string; aide: string }[] = [
  { id: 'tessiture', nom: 'Tessitures', aide: 'Confortable, extrême ou impossible ?' },
  { id: 'intrus', nom: 'Qui ne peut pas ?', aide: 'L’instrument qui n’atteint pas la note' },
  { id: 'transposition', nom: 'Transpositions', aide: 'Écrire la partie d’un instrument transpositeur' },
  { id: 'erreur', nom: 'Trouve l’erreur', aide: 'Un conducteur où une faute s’est glissée' },
];
const ZONES: Record<string, string> = { confortable: 'Confortable', extreme: 'Possible mais extrême', hors: 'Hors tessiture' };

function tessiture(niveau: number): Question {
  const i = tirer(INSTRUMENTS.filter((x) => niveau >= 2 || !x.transpo));
  const z = tirer(['confortable', 'confortable', 'extreme', 'hors']);
  let m: number;
  if (z === 'confortable') m = i.confMin + Math.floor(Math.random() * (i.confMax - i.confMin + 1));
  else if (z === 'extreme') {
    const extremes = [...range(i.min, i.confMin - 1), ...range(i.confMax + 1, i.max)];
    m = extremes.length ? tirer(extremes) : i.confMax;
  }
  else m = tirer([...range(i.min - 5, i.min - 1), ...range(i.max + 1, i.max + 5)]);
  const zr = zone(i, m), h = hauteurMidi(m, Math.random() < 0.5);
  const enEcrit = niveau >= 2 && !!i.transpo;
  const montre = enEcrit ? ecrit(i, h) : h;
  const reg = zr === 'hors' ? null : registreDe(i, m);
  return {
    type: 'tessiture', consigne: `${i.nom} : cette note est…`, contexte: enEcrit ? `Note écrite dans la partie (${i.transpo!.nom})` : 'Note en sons réels',
    options: Object.entries(ZONES).map(([id, texte]) => ({ id, texte })), bonnes: [zr],
    explication: `${nomH(montre)}${enEcrit ? ` écrit = ${nomH(h)} réel` : ''}. ${i.nom} : ${plage(i)}. ${reg ? `Registre ${reg.nom} : ${reg.caractere}.` : 'Note hors de portée de l’instrument.'}`,
    portee: { cle: enEcrit ? i.cle : m >= 57 ? 'sol' : 'fa', notes: [montre], legende: enEcrit ? 'écrit' : 'réel' },
    ecoute: [[m]],
  };
}

function range(a: number, b: number) { const r: number[] = []; for (let x = a; x <= b; x++) r.push(x); return r; }

function intrus(niveau: number): Question {
  for (;;) {
    const m = 36 + Math.floor(Math.random() * 54);
    const peuvent = INSTRUMENTS.filter((i) => zone(i, m) === 'confortable'), nePeuvent = INSTRUMENTS.filter((i) => zone(i, m) === 'hors' && (niveau >= 2 || Math.abs(m - (m < i.min ? i.min : i.max)) > 3));
    if (peuvent.length < 3 || !nePeuvent.length) continue;
    const bon = tirer(nePeuvent), choix = melanger([bon, ...melanger(peuvent).slice(0, 3)]);
    const h = hauteurMidi(m, Math.random() < 0.5);
    return {
      type: 'intrus', consigne: 'Lequel de ces instruments ne peut pas jouer cette note ?', contexte: 'Note en sons réels',
      options: choix.map((i) => ({ id: i.id, texte: i.nom })), bonnes: [bon.id],
      explication: `${nomH(h)} réel. ${bon.nom} : ${plage(bon)}. Les autres l’ont dans leur registre ${choix.filter((i) => i !== bon).map((i) => `${registreDe(i, m).nom} (${i.nom.toLowerCase()})`).join(', ')}.`,
      portee: { cle: m >= 57 ? 'sol' : 'fa', notes: [h], legende: 'réel' }, ecoute: [[m]],
    };
  }
}

const INTERVALLES: Record<number, string> = { 2: 'une seconde majeure', 3: 'une tierce mineure', 7: 'une quinte juste', 9: 'une sixte majeure', 12: 'une octave' };

function transposition(niveau: number): Question {
  const transpositeurs = INSTRUMENTS.filter((i) => i.transpo && (niveau >= 2 || ['clarinette', 'trompette', 'cor'].includes(i.id)));
  const i = tirer(transpositeurs);
  const m = i.confMin + Math.floor(Math.random() * (i.confMax - i.confMin + 1));
  const reel = hauteurMidi(m, Math.random() < 0.6);
  const bon = ecrit(i, reel), t = i.transpo!;
  const faux: Hauteur[] = [
    transposerH(reel, -t.lettres, -t.demiTons),                       // sens inverse
    reel,                                                               // pas transposé
    transposerH(reel, t.lettres, t.demiTons + (t.demiTons === 2 ? -1 : t.demiTons === 7 ? -2 : 1)), // mauvais intervalle
    transposerH(bon, bon.a > 0 ? 1 : -1, 0),                            // bonne hauteur, mauvaise orthographe
  ].filter((h) => nomH(h) !== nomH(bon) && Math.abs(h.a) <= 2);
  const uniques = [...new Map(faux.map((h) => [nomH(h), h])).values()].slice(0, 3);
  const options = melanger([bon, ...uniques]).map((h) => ({ id: nomH(h), texte: nomH(h) }));
  return {
    type: 'transposition', consigne: `Quelle note écris-tu dans la partie de ${i.nom.toLowerCase()} ?`, contexte: `Son réel voulu : ${nomH(reel)}`,
    options, bonnes: [nomH(bon)],
    explication: `${i.nom} : ${t.nom}. Pour entendre ${nomH(reel)}, on écrit ${nomH(bon)} : ${INTERVALLES[Math.abs(t.demiTons)]} ${t.demiTons > 0 ? 'au-dessus' : 'en dessous'} du son réel. L’orthographe suit l’intervalle : la lettre bouge d’autant, même si une autre note sonnerait pareil.`,
    portee: { cle: m >= 57 ? 'sol' : 'fa', notes: [reel], legende: 'réel voulu' }, ecoute: [[m]],
  };
}

// ---------------------------------------------------------------- trouve l'erreur
const PUPITRES: string[][] = [['flute', 'hautbois', 'violon', 'trompette', 'clarinette'], ['clarinette', 'alto', 'cor', 'hautbois'], ['cor', 'alto', 'violoncelle', 'basson', 'trombone'], ['violoncelle', 'basson', 'tromboneb', 'tuba', 'contrebasse']];
interface Ligne { id: string; i: Instrument; h: Hauteur; ecrit: Hauteur; nuance: string }

function erreur(niveau: number): Question {
  for (let essai = 0; essai < 200; essai++) {
    const ton: Ton = tirer(TOUS_LES_TONS);
    const a = tirer([...diatoniques(ton).slice(0, 6).filter((x) => x.q !== 'dim'), dominante7(ton)]);
    const v = conduire([a])[0];
    const lignes: Ligne[] = [];
    let ok = true;
    v.forEach((n, k) => {
      const choix = PUPITRES[3 - k].map(instrument).filter((i) => zone(i, n.midi) === 'confortable' && !lignes.some((l) => l.i.id === i.id));
      if (!choix.length) { ok = false; return; }
      const i = tirer(choix), h = hauteurDe(n.t, n.midi);
      lignes.push({ id: `l${k}`, i, h, ecrit: ecrit(i, h), nuance: 'mf' });
    });
    if (!ok) continue;
    lignes.reverse();                           // du plus aigu au plus grave, comme un conducteur
    const types = ['tessiture', 'transposition', ...(niveau >= 2 ? ['grave', 'couverte'] : [])];
    const faute = tirer(types);
    let bonnes: string[] = [], explication = '';
    if (faute === 'tessiture') {
      const k = Math.floor(Math.random() * lignes.length), l = lignes[k], m = midiDe(l.h);
      const candidats = INSTRUMENTS.filter((i) => i.famille !== 'voix' && zone(i, m) === 'hors' && Math.min(Math.abs(m - i.min), Math.abs(m - i.max)) <= 12);
      if (!candidats.length) continue;
      const i = tirer(candidats);
      lignes[k] = { ...l, i, ecrit: ecrit(i, l.h) };
      bonnes = [l.id];
      explication = `${i.nom} ne descend ou ne monte pas jusqu’à ${nomH(l.h)} : ${plage(i)}. Confie cette note à un autre pupitre, ou change d’octave.`;
    } else if (faute === 'transposition') {
      let k = lignes.findIndex((l) => l.i.transpo && l.i.id !== 'contrebasse');
      if (k < 0) {
        k = lignes.findIndex((l) => ['clarinette', 'trompette', 'cor'].some((id) => zone(instrument(id), midiDe(l.h)) === 'confortable'));
        if (k < 0) continue;
        const id = ['clarinette', 'trompette', 'cor'].find((x) => zone(instrument(x), midiDe(lignes[k].h)) === 'confortable')!;
        lignes[k] = { ...lignes[k], i: instrument(id), ecrit: ecrit(instrument(id), lignes[k].h) };
      }
      const l = lignes[k], t = l.i.transpo!;
      const fautif = tirer([l.h, transposerH(l.h, -t.lettres, -t.demiTons)]);
      lignes[k] = { ...l, ecrit: fautif };
      bonnes = [l.id];
      explication = `${l.i.nom} : ${t.nom}. Pour ${nomH(l.h)} réel, la partie doit porter ${nomH(ecrit(l.i, l.h))}, pas ${nomH(fautif)}${nomH(fautif) === nomH(l.h) ? ' (la note n’a pas été transposée)' : ' (transposée dans le mauvais sens)'}.`;
    } else if (faute === 'grave') {
      // basse et voix au-dessus à une tierce l'une de l'autre, dans l'extrême grave : bouillie
      const b = lignes[lignes.length - 1], t = lignes[lignes.length - 2], mb = midiDe(b.h);
      if (mb > 47) {
        const bas = { ...b.h, o: b.h.o - 1 };
        if (zone(b.i, midiDe(bas)) === 'hors') continue;
        lignes[lignes.length - 1] = { ...b, h: bas, ecrit: ecrit(b.i, bas) };
      }
      const basse = lignes[lignes.length - 1].h, mB = midiDe(basse);
      const tierce = transposerH(basse, 2, [3, 4].find((s) => [...v.map((n) => n.midi % 12)].includes((mB + s) % 12)) ?? 4);
      if (zone(t.i, midiDe(tierce)) === 'hors' || mB > 45) continue;
      lignes[lignes.length - 2] = { ...t, h: tierce, ecrit: ecrit(t.i, tierce) };
      bonnes = [lignes[lignes.length - 1].id, lignes[lignes.length - 2].id];
      explication = `${nomH(basse)} et ${nomH(tierce)} sont à une tierce dans l’extrême grave : le son devient boueux. Sous do3 (do2 en notation française), garde au moins une quinte ou une octave entre les deux voix graves.`;
    } else {
      // la mélodie confiée à la flûte dans son grave, sous des cuivres forte
      const s = lignes[0], m = midiDe(s.h);
      if (m < 60 || m > 67) continue;
      lignes[0] = { ...s, i: instrument('flute'), ecrit: s.h, nuance: 'mf' };
      let cuivres = 0;
      for (let k = 1; k < lignes.length; k++) if (lignes[k].i.famille === 'cuivres' || zone(instrument('cor'), midiDe(lignes[k].h)) === 'confortable') {
        if (lignes[k].i.famille !== 'cuivres') lignes[k] = { ...lignes[k], i: instrument('cor'), ecrit: ecrit(instrument('cor'), lignes[k].h) };
        lignes[k].nuance = 'ff'; cuivres++;
      }
      if (cuivres < 1) continue;
      bonnes = [lignes[0].id];
      explication = `La mélodie est à la flûte dans son registre grave (${nomH(s.h)}), doux et sans projection, alors que les cuivres jouent ff : elle sera couverte. Monte-la à l’octave, double-la (hautbois, violons), ou baisse les cuivres.`;
    }
    return {
      type: 'erreur', consigne: 'Une faute s’est glissée dans ce conducteur. Quelle ligne pose problème ?', contexte: `${nomAccord(a)} en ${nomTon(ton).toLowerCase()} · sons réels et notes écrites dans les parties`,
      options: lignes.map((l) => ({ id: l.id, texte: l.i.nom })), bonnes, explication,
      conducteur: lignes.map((l) => ({ id: l.id, instrument: l.i.nom, reel: nomH(l.h), ecrit: nomH(l.ecrit), nuance: l.nuance })),
      ecoute: [lignes.map((l) => midiDe(l.h))],
    };
  }
  return tessiture(niveau);
}

export function questionOrchestre(type: TypeOrchestre, niveau: number): Question {
  switch (type) {
    case 'tessiture': return tessiture(niveau);
    case 'intrus': return intrus(niveau);
    case 'transposition': return transposition(niveau);
    default: return erreur(niveau);
  }
}

