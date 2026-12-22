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

// ---------------------------------------------------------------- jeu en direct (clavier MIDI ou souris)
const tenues = new Map<number, { o: OscillatorNode; g: GainNode }>();

/** Une touche enfoncée : le son tient jusqu'au relâchement. */
export function toucheOn(midi: number, velocite = 90) {
  toucheOff(midi);
  const c = ctx(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
  o.type = 'triangle';
  o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.05 + 0.1 * (velocite / 127), t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.03, t + 1.5);
  o.connect(g).connect(c.destination);
  o.start(t);
  tenues.set(midi, { o, g });
}

export function toucheOff(midi: number) {
  const n = tenues.get(midi);
  if (!n || !contexte) return;
  const t = contexte.currentTime;
  n.g.gain.cancelScheduledValues(t);
  n.g.gain.setValueAtTime(Math.max(0.0001, n.g.gain.value), t);
  n.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
  n.o.stop(t + 0.3);
  tenues.delete(midi);
}
