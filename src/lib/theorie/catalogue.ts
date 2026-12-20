// Catalogue des gammes.
// Les gammes de 7 notes « mères » génèrent automatiquement leurs 7 modes (par rotation).
// Formules : degrés comparés à la gamme majeure (b = bémol, # = dièse, d = demi-bémol / quart de ton).

export interface Gamme {
  id: string;
  nom: string;
  famille: string;
  formule: string;
  alias: string;
  mere?: number; // indice de la gamme mère (modes générés)
  rang?: number; // numéro du mode dans sa gamme mère (0 = la gamme mère)
}

const MAJ = [0, 2, 4, 5, 7, 9, 11];
const CHROMATIQUE = ['1', 'b2', '2', 'b3', '3', '4', '#4', '5', 'b6', '6', 'b7', '7'];

/** Formule (« 1 2 b3 … ») à partir des demi-tons. `simple` évite les doubles altérations. */
export function formuleDe(semis: number[], simple = false): string {
  if (semis.length === 7) {
    const t = semis.map((s, i) => {
      const a = s - MAJ[i];
      if (Math.abs(a) > (simple ? 1 : 2)) return null;
      return (a < 0 ? 'b'.repeat(-a) : '#'.repeat(a)) + (i + 1);
    });
    if (t.every(Boolean)) return t.join(' ');
  }
  return semis.map((s) => CHROMATIQUE[s]).join(' ');
}

// [famille, demi-tons de la gamme mère, noms des 7 modes : "id|Nom|Autres noms" ou "" si pas de nom usuel]
const MERES: [string, string, string[]][] = [
  ['Majeur et ses modes', '0 2 4 5 7 9 11', ['majeur|Majeur|Ionien, Bilawal (thât indien), Ajam (maqâm)', 'dorien|Dorien|Kafi (thât indien)', 'phrygien|Phrygien|Bhairavi (thât indien), Kurd (maqâm)', 'lydien|Lydien|Kalyan (thât indien)', 'mixolydien|Mixolydien|Khamaj (thât indien)', 'mineur|Mineur naturel|Éolien, Asavari (thât indien)', 'locrien|Locrien|']],
  ['Mineur mélodique et ses modes', '0 2 3 5 7 9 11', ['melodique|Mineur mélodique|Mineur jazz', 'dorienb2|Dorien ♭2|Phrygien ♮6', 'lydienaug|Lydien augmenté|', 'lydiendom|Lydien dominant|Gamme acoustique, gamme de Bartók', 'mixob6|Mixolydien ♭6|Gamme hindoue, majeur-mineur', 'locrien2|Locrien ♮2|Demi-diminuée', 'altere|Altérée|Superlocrien']],
  ['Mineur harmonique et ses modes', '0 2 3 5 7 8 11', ['harmonique|Mineur harmonique|Nahawand (forme montante)', 'locrien6|Locrien ♮6|', 'ionien5|Ionien ♯5|Ionien augmenté', 'dorien4|Dorien ♯4|Roumain mineur, ukrainien dorien, Misheberakh, Nikriz', 'phrygiendom|Phrygien dominant|Freygish, Ahava Rabbah, Hijaz, mode espagnol', 'lydien2|Lydien ♯2|', 'ultralocrien|Ultralocrien|Superlocrien ♭♭7']],
  ['Majeur harmonique et ses modes', '0 2 4 5 7 8 11', ['majharm|Majeur harmonique|', 'dorienb5|Dorien ♭5|', 'phrygienb4|Phrygien ♭4|', 'lydienb3|Lydien ♭3|', 'mixob2|Mixolydien ♭2|', 'lydienaug2|Lydien augmenté ♯2|', 'locrienbb7|Locrien ♭♭7|']],
  ['Double harmonique et ses modes', '0 1 4 5 7 8 11', ['doubleharm|Double harmonique|Byzantine, arabe, Hijaz Kar, Bhairav (thât indien)', 'lydien2s6|Lydien ♯2 ♯6|', 'ultraphrygien|Ultraphrygien|', 'hongroismin|Mineur hongrois|Tsigane, Nawa Athar (maqâm)', 'oriental|Orientale|', 'ionien2s5|Ionien ♯2 ♯5|', 'locrienbb3|Locrien ♭♭3 ♭♭7|']],
  ['Napolitaine majeure et ses modes', '0 1 3 5 7 9 11', ['napmaj|Napolitaine majeure|', 'lydaug6|Lydien augmenté ♯6|', 'lyddomaug|Lydien dominant augmenté|', 'lydmin|Majeur lydien mineur|', 'majlocrien|Majeur locrien|Majeur arabe', '', 'superlocbb3|Superlocrien ♭♭3|']],
  ['Napolitaine mineure et ses modes', '0 1 3 5 7 8 11', ['napmin|Napolitaine mineure|', 'lydien6|Lydien ♯6|', 'mixoaug|Mixolydien augmenté|', 'tsigane|Tsigane hongroise|Gamme gitane', '', '', '']],
  ['Majeur hongrois et ses modes', '0 3 4 6 7 9 10', ['hongroismaj|Majeur hongrois|', '', '', '', '', '', '']],
  ['Persane et ses modes', '0 1 4 5 6 8 11', ['persane|Persane|', '', '', '', '', '', '']],
  ['Énigmatique et ses modes', '0 1 4 6 8 10 11', ['enigmatique|Énigmatique|Gamme de Verdi', '', '', '', '', '', '']],
];

const AUTRES = `freygish|Freygish|Juives (klezmer, nusach)|1 b2 3 4 5 b6 b7|Ahava Rabbah ; mêmes notes que le phrygien dominant
misheberakh|Misheberakh|Juives (klezmer, nusach)|1 2 b3 #4 5 6 b7|Av HaRachamim ; mêmes notes que le dorien ♯4
adonai|Adonai Malakh|Juives (klezmer, nusach)|1 2 3 4 5 6 b7|Variantes avec ♭3 et ♭6 dans l'octave supérieure
magenavot|Magen Avot|Juives (klezmer, nusach)|1 2 b3 4 5 b6 b7|Souvent avec la 7e majeure en montant
ajam|Ajam|Arabes (maqâms)|1 2 3 4 5 6 7|Mêmes notes que le majeur
nahawand|Nahawand|Arabes (maqâms)|1 2 b3 4 5 b6 7|Forme montante ; 7e mineure en descendant
kurd|Kurd|Arabes (maqâms)|1 b2 b3 4 5 b6 b7|Mêmes notes que le phrygien
hijaz|Hijaz|Arabes (maqâms)|1 b2 3 4 5 b6 b7|Mêmes notes que le phrygien dominant
hijazkar|Hijaz Kar|Arabes (maqâms)|1 b2 3 4 5 b6 7|Mêmes notes que le double harmonique
nikriz|Nikriz|Arabes (maqâms)|1 2 b3 #4 5 6 b7|
nawaathar|Nawa Athar|Arabes (maqâms)|1 2 b3 #4 5 b6 7|Mêmes notes que le mineur hongrois
rast|Rast|Arabes (maqâms)|1 2 d3 4 5 6 d7|Quarts de ton sur la 3ce et la 7e
bayati|Bayati|Arabes (maqâms)|1 d2 b3 4 5 b6 b7|Quart de ton sur la 2de
saba|Saba|Arabes (maqâms)|1 d2 b3 b4 5 b6 b7|Quart de ton sur la 2de, 4te diminuée
suznak|Suznak|Arabes (maqâms)|1 2 d3 4 5 b6 7|Rast en bas, Hijaz en haut
todi|Todi|Ragas indiens (thâts)|1 b2 b3 #4 5 b6 7|
purvi|Purvi|Ragas indiens (thâts)|1 b2 3 #4 5 b6 7|
marwa|Marwa|Ragas indiens (thâts)|1 b2 3 #4 5 6 7|
pentamaj|Pentatonique majeure|Pentatoniques et asiatiques|1 2 3 5 6|Gong (chinoise)
pentamin|Pentatonique mineure|Pentatoniques et asiatiques|1 b3 4 5 b7|
hirajoshi|Hirajoshi|Pentatoniques et asiatiques|1 2 b3 5 b6|Japonaise
in|In|Pentatoniques et asiatiques|1 b2 4 5 b6|Miyako-bushi (japonaise)
insen|Insen|Pentatoniques et asiatiques|1 b2 4 5 b7|Japonaise
iwato|Iwato|Pentatoniques et asiatiques|1 b2 4 b5 b7|Japonaise
kumoi|Kumoi|Pentatoniques et asiatiques|1 2 b3 5 6|Japonaise
yo|Yo|Pentatoniques et asiatiques|1 2 4 5 6|Japonaise
pelog|Pelog (approché)|Pentatoniques et asiatiques|1 b2 b3 5 b6|Gamelan indonésien, ramené au tempérament égal
egyptienne|Égyptienne|Pentatoniques et asiatiques|1 2 4 5 b7|Pentatonique suspendue
messiaen1|Mode 1 de Messiaen|Modes de Messiaen|1 2 3 #4 #5 #6|Par tons ; 2 transpositions possibles
dimdt|Mode 2 de Messiaen (demi-ton, ton)|Modes de Messiaen|1 b2 #2 3 #4 5 6 b7|Diminuée demi-ton, ton ; octatonique ; 3 transpositions
dimtd|Mode 2 de Messiaen (ton, demi-ton)|Modes de Messiaen|1 2 b3 4 b5 b6 6 7|Diminuée ton, demi-ton ; octatonique
messiaen3|Mode 3 de Messiaen|Modes de Messiaen|1 2 b3 3 #4 5 b6 b7 7|9 notes ; 4 transpositions
messiaen4|Mode 4 de Messiaen|Modes de Messiaen|1 b2 2 4 #4 5 b6 7|8 notes ; 6 transpositions
messiaen5|Mode 5 de Messiaen|Modes de Messiaen|1 b2 4 #4 5 7|6 notes ; 6 transpositions
messiaen6|Mode 6 de Messiaen|Modes de Messiaen|1 2 3 4 #4 #5 #6 7|8 notes ; 6 transpositions
messiaen7|Mode 7 de Messiaen|Modes de Messiaen|1 b2 2 b3 4 #4 5 b6 6 7|10 notes ; 6 transpositions
augmentee|Augmentée|Autres gammes de 6 notes|1 #2 3 5 #5 7|Symétrique
promethee|Prométhée|Autres gammes de 6 notes|1 2 3 #4 6 b7|Accord mystique de Scriabine
triton|Triton|Autres gammes de 6 notes|1 b2 3 b5 5 b7|Symétrique
istrienne|Istrienne|Autres gammes de 6 notes|1 b2 b3 b4 b5 5|Musique traditionnelle d'Istrie
espagnole8|Espagnole à 8 notes|Autres gammes de 8 notes et plus|1 b2 #2 3 4 b5 b6 b7|Phrygien dominant enrichi
bluesnona|Blues à 9 notes|Autres gammes de 8 notes et plus|1 2 b3 3 4 b5 5 6 b7|
bluesmin|Blues mineur|Blues et bebop|1 b3 4 #4 5 b7|
bluesmaj|Blues majeur|Blues et bebop|1 2 b3 3 5 6|
bebopdom|Bebop dominante|Blues et bebop|1 2 3 4 5 6 b7 7|
bebopmaj|Bebop majeure|Blues et bebop|1 2 3 4 5 #5 6 7|
bebopmin|Bebop mineure|Blues et bebop|1 2 b3 3 4 5 6 b7|Bebop dorienne
bebopmel|Bebop mineur mélodique|Blues et bebop|1 2 b3 4 5 #5 6 7|
bebopharm|Bebop mineur harmonique|Blues et bebop|1 2 b3 4 5 b6 b7 7|`;

function construire(): Gamme[] {
  const liste: Gamme[] = [];
  MERES.forEach(([famille, base, noms], m) => {
    const s0 = base.split(' ').map(Number);
    const mere = noms[0].split('|')[1];
    s0.forEach((r, k) => {
      const semis = s0.map((_, i) => (s0[(i + k) % 7] - r + 12) % 12);
      const [id, nom, alias] = (noms[k] || '').split('|');
      liste.push({
        id: id || `m${m}-${k + 1}`,
        nom: nom || `${mere}, mode ${k + 1}`,
        famille,
        formule: formuleDe(semis),
        alias: alias || '',
        mere: m,
        rang: k,
      });
    });
  });
  AUTRES.split('\n').forEach((l) => {
    const [id, nom, famille, formule, alias] = l.split('|');
    liste.push({ id, nom, famille, formule, alias: alias || '' });
  });
  return liste;
}

export const CATALOGUE: Gamme[] = construire();

export const ORIGINE: Record<string, string> = {
  'Majeur et ses modes': 'Classique',
  'Mineur harmonique et ses modes': 'Classique',
  'Majeur harmonique et ses modes': 'Classique',
  'Napolitaine majeure et ses modes': 'Classique',
  'Napolitaine mineure et ses modes': 'Classique',
  'Énigmatique et ses modes': 'Classique',
  'Mineur mélodique et ses modes': 'Jazz et blues',
  'Blues et bebop': 'Jazz et blues',
  'Double harmonique et ses modes': "Orient et Europe de l'Est",
  'Majeur hongrois et ses modes': "Orient et Europe de l'Est",
  'Persane et ses modes': "Orient et Europe de l'Est",
  'Juives (klezmer, nusach)': 'Musique juive',
  'Arabes (maqâms)': 'Monde arabe',
  'Ragas indiens (thâts)': 'Inde',
  'Pentatoniques et asiatiques': 'Asie et pentatoniques',
  'Modes de Messiaen': 'XXe siècle',
  'Autres gammes de 6 notes': 'XXe siècle',
  'Autres gammes de 8 notes et plus': 'XXe siècle',
};

export const ORIGINES = ['Classique', 'Jazz et blues', "Orient et Europe de l'Est", 'Musique juive', 'Monde arabe', 'Inde', 'Asie et pentatoniques', 'XXe siècle'];
export const COULEURS = ['Lumineuses', 'Sombres', 'Orientales', 'Mystérieuses', 'Instables', 'Épurées', 'Jazz'];
export const ESSENTIELLES = ['majeur', 'mineur', 'harmonique', 'melodique', 'dorien', 'phrygien', 'lydien', 'mixolydien', 'locrien', 'phrygiendom', 'doubleharm', 'hongroismin', 'pentamaj', 'pentamin', 'bluesmin', 'messiaen1'];
