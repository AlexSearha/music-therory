// Lecture d'un clavier MIDI branché à l'ordinateur (Web MIDI, Chrome et Edge), avec la pédale de sustain.
import { useEffect, useRef, useState } from 'react';

export type EtatMidi = 'attente' | 'connecte' | 'aucun' | 'refuse' | 'indisponible';
export interface Clavier { etat: EtatMidi; appareils: string[]; enfoncees: number[]; pedale: boolean }

interface Rappels { onNote?: (midi: number, velocite: number) => void; offNote?: (midi: number) => void }

/** Notes qui sonnent (enfoncées, ou tenues par la pédale), et état de la connexion. */
export function useClavierMidi(rappels: Rappels): Clavier {
  const [etat, setEtat] = useState<EtatMidi>(() => (typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator ? 'attente' : 'indisponible'));
  const [appareils, setAppareils] = useState<string[]>([]);
  const [enfoncees, setEnfoncees] = useState<number[]>([]);
  const [pedale, setPedale] = useState(false);
  const r = useRef(rappels);
  useEffect(() => { r.current = rappels; });

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('requestMIDIAccess' in navigator)) return;
    let acces: MIDIAccess | null = null, fini = false;
    const doigts = new Set<number>(), tenues = new Set<number>();
    let sustain = false;
    const publier = () => setEnfoncees([...new Set([...doigts, ...tenues])].sort((a, b) => a - b));
    const message = (e: MIDIMessageEvent) => {
      const d = e.data;
      if (!d || d.length < 2) return;
      const type = d[0] & 0xf0, n = d[1], v = d.length > 2 ? d[2] : 0;
      if (type === 0x90 && v > 0) { doigts.add(n); tenues.delete(n); r.current.onNote?.(n, v); publier(); }
      else if (type === 0x80 || (type === 0x90 && v === 0)) {
        doigts.delete(n);
        if (sustain) tenues.add(n); else r.current.offNote?.(n);
        publier();
      } else if (type === 0xb0 && n === 64) {
        sustain = v >= 64; setPedale(sustain);
        if (!sustain) { tenues.forEach((x) => r.current.offNote?.(x)); tenues.clear(); publier(); }
      }
    };
    const brancher = () => {
      if (!acces) return;
      const noms: string[] = [];
      acces.inputs.forEach((entree) => { entree.onmidimessage = message; noms.push(entree.name || 'Clavier MIDI'); });
      setAppareils(noms);
      setEtat(noms.length ? 'connecte' : 'aucun');
    };
    navigator.requestMIDIAccess().then((a) => {
      if (fini) return;
      acces = a; brancher();
      a.onstatechange = brancher;
    }).catch(() => setEtat('refuse'));
    return () => {
      fini = true;
      if (acces) { acces.inputs.forEach((entree) => { entree.onmidimessage = null; }); acces.onstatechange = null; }
    };
  }, []);

  return { etat, appareils, enfoncees, pedale };
}
