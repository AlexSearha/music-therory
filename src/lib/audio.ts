// Son simple généré par le navigateur (onde triangle), avec quarts de ton possibles.
let contexte: AudioContext | null = null;
let enCours: OscillatorNode[] = [];

function ctx(): AudioContext {
  if (!contexte) contexte = new AudioContext();
  if (contexte.state === 'suspended') void contexte.resume();
  return contexte;
}

export function arreter() {
  enCours.forEach((o) => { try { o.stop(); } catch { /* déjà arrêté */ } });
  enCours = [];
}

function note(c: AudioContext, midi: number, debut: number, duree: number, volume: number) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = 'triangle';
  o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
  g.gain.setValueAtTime(0, debut);
  g.gain.linearRampToValueAtTime(volume, debut + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, debut + duree);
  o.connect(g).connect(c.destination);
  o.start(debut);
  o.stop(debut + duree + 0.05);
  enCours.push(o);
  o.onended = () => { enCours = enCours.filter((x) => x !== o); };
}

/** Notes jouées l'une après l'autre. */
export function jouerSuite(midis: number[], pas = 0.3) {
  arreter();
  const c = ctx(), t0 = c.currentTime + 0.05;
  midis.forEach((m, i) => note(c, m, t0 + i * pas, 0.55, 0.2));
}

/** Notes jouées ensemble (accord). */
export function jouerAccord(midis: number[]) {
  arreter();
  const c = ctx(), t0 = c.currentTime + 0.05;
  midis.forEach((m) => note(c, m, t0, 1.6, 0.12));
}

/** Suite d'accords (progression). */
export function jouerAccords(accords: number[][], duree = 1.1) {
  arreter();
  const c = ctx(), t0 = c.currentTime + 0.05;
  accords.forEach((a, i) => a.forEach((m) => note(c, m, t0 + i * duree, duree * 0.95, 0.11)));
}

/** Gamme en montant puis en descendant. */
export const jouerGamme = (midis: number[]) => jouerSuite(midis.concat(midis.slice(0, -1).reverse()));
