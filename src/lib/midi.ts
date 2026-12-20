// Écriture d'un fichier MIDI standard (format 0, une piste), à glisser dans Cubase.
export interface EvenementMidi { debut: number; duree: number; notes: number[] } // en noires

const TPQ = 480; // tics par noire

function longueurVariable(n: number): number[] {
  const octets = [n & 0x7f];
  while ((n >>= 7)) octets.unshift((n & 0x7f) | 0x80);
  return octets;
}

export function fichierMidi(evenements: EvenementMidi[], tempo = 90, nom = 'Quintes'): Uint8Array {
  const messages: { t: number; octets: number[] }[] = [];
  for (const e of evenements) {
    for (const n of e.notes) {
      const hauteur = Math.max(0, Math.min(127, Math.round(n))); // les quarts de ton sont arrondis
      messages.push({ t: Math.round(e.debut * TPQ), octets: [0x90, hauteur, 80] });
      messages.push({ t: Math.round((e.debut + e.duree) * TPQ), octets: [0x80, hauteur, 0] });
    }
  }
  messages.sort((a, b) => a.t - b.t || (a.octets[0] === 0x80 ? -1 : 1));
  const usParNoire = Math.round(60000000 / tempo);
  const titre = Array.from(new TextEncoder().encode(nom));
  const piste: number[] = [0x00, 0xff, 0x03, ...longueurVariable(titre.length), ...titre, 0x00, 0xff, 0x51, 0x03, (usParNoire >> 16) & 0xff, (usParNoire >> 8) & 0xff, usParNoire & 0xff];
  let dernier = 0;
  for (const m of messages) { piste.push(...longueurVariable(m.t - dernier), ...m.octets); dernier = m.t; }
  piste.push(0x00, 0xff, 0x2f, 0x00);
  const u32 = (n: number) => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
  return new Uint8Array([0x4d, 0x54, 0x68, 0x64, ...u32(6), 0, 0, 0, 1, (TPQ >> 8) & 0xff, TPQ & 0xff, 0x4d, 0x54, 0x72, 0x6b, ...u32(piste.length), ...piste]);
}

export function telecharger(donnees: Uint8Array, nomFichier: string) {
  const url = URL.createObjectURL(new Blob([donnees as BlobPart], { type: 'audio/midi' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nomFichier;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Nom de fichier sans caractères gênants. */
export const nomDeFichier = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[♯]/g, ' diese').replace(/[♭]/g, ' bemol').replace(/[^A-Za-z0-9 _.-]+/g, '').replace(/\s+/g, ' ').trim() || 'quintes';
