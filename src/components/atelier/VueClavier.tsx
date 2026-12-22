import { useEffect, useMemo, useRef, useState } from 'react';
import type { ModeSuggestions } from '@/lib/etat';
import { useClavierMidi } from '@/lib/clavierMidi';
import { jouerAccords, toucheOff, toucheOn } from '@/lib/audio';
import { mod12, transposer } from '@/lib/theorie/moteur';
import {
  chiffrer, devinerTon, nomAccord, nomTon, nomTonCourt, notesAccord, reconnaitreAccord, roleDe, suitesApres,
  type Accord, type Suite, type Ton,
} from '@/lib/theorie/harmonie';
import { SelecteurTon, exporterAccords, midisDe, voicer } from './Communs';

interface Props {
  tonFixe: Ton | null; tonDefaut: Ton; suggestions: ModeSuggestions; son: boolean;
  onChanger: (m: { clavierTon?: Ton | null; clavierSuggestions?: ModeSuggestions; clavierSon?: boolean }) => void;
  onGarder: (titre: string, detail: string, accords: { nom: string; midis: number[] }[]) => void;
}
interface Joue { a: Accord; midis: number[] }

const NOIRES = [1, 3, 6, 8, 10];
const NOMS = ['do', 'do♯', 'ré', 'mi♭', 'mi', 'fa', 'fa♯', 'sol', 'sol♯', 'la', 'si♭', 'si'];

/** Ce que tu joues sur ton clavier MIDI, en direct : l'accord, sa fonction, la tonalité, et où aller ensuite. */
export function VueClavier({ tonFixe, tonDefaut, suggestions, son, onChanger, onGarder }: Props) {
  const sonRef = useRef(son);
  useEffect(() => { sonRef.current = son; }, [son]);
  const midi = useClavierMidi({
    onNote: (n, v) => { if (sonRef.current) toucheOn(n, v); },
    offNote: (n) => toucheOff(n),
  });
  const [souris, setSouris] = useState<number[]>([]);
  const [historique, setHistorique] = useState<Joue[]>([]);
  const sonnent = useMemo(() => [...new Set([...midi.enfoncees, ...souris])].sort((a, b) => a - b), [midi.enfoncees, souris]);

  const [devine, setDevine] = useState<{ ton: Ton; confiance: number } | null>(null);
  const ton = tonFixe ?? devine?.ton ?? tonDefaut;
  const actuel = useMemo(() => reconnaitreAccord(sonnent, ton), [sonnent, ton]);

  // un accord tenu un instant entre dans l'historique
  useEffect(() => {
    if (!actuel) return;
    const id = setTimeout(() => {
      const dernier = historique[historique.length - 1];
      if (dernier && nomAccord(dernier.a) === nomAccord(actuel)) return;
      const h = [...historique, { a: actuel, midis: sonnent }].slice(-16);
      setHistorique(h);
      // la tonalité devinée change seulement si une autre est nettement plus probable
      setDevine(h.length >= 2 ? devinerTon(h.slice(-8).map((x) => x.a), devine?.ton ?? null) : null);
    }, 180);
    return () => clearTimeout(id);
  }, [actuel, sonnent, historique, devine]);

  const affiche = actuel ?? historique[historique.length - 1]?.a ?? null;
  const base = suggestions === 'apres' ? historique[historique.length - 2]?.a : affiche;
  const choixJoue = suggestions === 'apres' ? historique[historique.length - 1]?.a : null;
  const suites = useMemo(() => (base ? suitesApres(base, ton) : null), [base, ton]);

  const basculer = (n: number) => {
    setSouris((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n]));
    if (!souris.includes(n)) { toucheOn(n, 90); setTimeout(() => toucheOff(n), 600); }
  };
  const bas = Math.min(36, ...sonnent.map((n) => n - mod12(n))), haut = Math.max(83, ...sonnent.map((n) => n - mod12(n) + 11));
  const touches = Array.from({ length: haut - bas + 1 }, (_, i) => bas + i);
  const blanches = touches.filter((n) => !NOIRES.includes(mod12(n)));
  const L = 28;

  const tension = (a: Accord): string => {
    if (a.q === '7') {
      const cible = transposer(a.fond, 3, 5);
      return `${notesAccord(a).join(' · ')} — la septième ${notesAccord(a)[3]} veut descendre, la tierce ${notesAccord(a)[1]} monter vers ${notesAccord({ fond: cible, q: 'M' })[0]}.`;
    }
    if (a.q === '°7') return `${notesAccord(a).join(' · ')} — symétrique : quatre résolutions possibles selon l’orthographe.`;
    return notesAccord(a).join(' · ');
  };
  const jouerSuite = (s: Suite) => jouerAccords(midisDe(voicer(s.accords)), 1.1);
  const memeSuite = (s: Suite) => !!choixJoue && s.accords[1] && nomAccord(s.accords[1]) === nomAccord(choixJoue);

  const message = {
    attente: 'Recherche des claviers MIDI…',
    connecte: `${midi.appareils.join(', ')} connecté`,
    aucun: 'Aucun clavier MIDI détecté : branche-le, il apparaît tout seul. En attendant, clique les touches ci-dessous.',
    refuse: 'Accès au MIDI refusé : autorise-le dans les réglages du site (icône à gauche de l’adresse), puis recharge.',
    indisponible: 'Ce navigateur ne lit pas les claviers MIDI : ouvre Quintes dans Chrome ou Edge. La souris marche partout.',
  }[midi.etat];

  return (
    <div className="page">
      <main className="colonne-droite" style={{ flexBasis: 680 }}>
        <p className={`etat-midi ${midi.etat}`} role="status"><span className="voyant" />{message}</p>

        <section className="carte" style={{ padding: 22, display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'center' }}>
          <div style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span className="etiquette">{actuel ? 'Tu joues' : affiche ? 'Dernier accord' : 'Joue un accord'}</span>
            <div className="titre-serif accord-joue">{affiche ? nomAccord(affiche) : '—'}</div>
            {affiche && <span style={{ fontSize: 18 }}>{chiffrer(affiche, ton)} · {roleDe(affiche, ton)} de {nomTonCourt(ton)}</span>}
            <span className="aide" style={{ fontSize: 14 }}>{affiche ? tension(affiche) : sonnent.length ? `${sonnent.map((n) => NOMS[mod12(n)]).join(' · ')} : pas encore un accord (3 notes au moins).` : 'Trois notes ou plus, tenues ensemble. La pédale de sustain compte.'}</span>
          </div>
          <div className="defile" style={{ flex: '0 1 auto', maxWidth: '100%' }}>
            <div className="piano" style={{ width: blanches.length * L }}>
              {touches.map((n) => {
                const noire = NOIRES.includes(mod12(n));
                const x = noire ? blanches.filter((b) => b < n).length * L - 9 : blanches.indexOf(n) * L;
                const enf = sonnent.includes(n);
                return (
                  <button key={n} className={`touche-p ${noire ? 'noire' : 'blanche'}${enf ? ' enfoncee' : ''}`} style={{ left: x, width: noire ? 18 : L }}
                    aria-pressed={enf} aria-label={`${NOMS[mod12(n)]} ${Math.floor(n / 12) - 1}`} onClick={() => basculer(n)}>
                    {enf && <span>{NOMS[mod12(n)]}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="carte" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="ligne-titre" style={{ marginBottom: 0 }}>
            <h2>Ce que tu viens de jouer</h2>
            <span className="aide" style={{ fontSize: 13 }}>
              {tonFixe ? <>Tonalité choisie : <strong style={{ color: 'var(--texte)' }}>{nomTon(ton)}</strong></>
                : devine ? <>Tonalité devinée : <strong style={{ color: 'var(--texte)' }}>{nomTon(ton)}</strong> · sûre à {Math.round(devine.confiance * 100)} %</>
                  : `Tonalité devinée après deux accords (en attendant : ${nomTonCourt(ton)})`}
            </span>
          </div>
          {!historique.length && <p className="aide" style={{ fontSize: 14 }}>Les accords tenus s’ajoutent ici, avec leur degré dans la tonalité.</p>}
          {historique.length > 0 && (
            <div className="historique">
              {historique.map((h, i) => {
                const ch = chiffrer(h.a, ton), role = roleDe(h.a, ton), dernier = i === historique.length - 1;
                const couleur = /emprunt|chromatique|napolitaine|sixte|secondaire|picarde/.test(role);
                return (
                  <button key={i} className={`jalon${dernier ? ' dernier' : ''}${couleur ? ' couleur' : ''}`} onClick={() => jouerAccords([h.midis], 1.4)}>
                    <strong>{nomAccord(h.a)}</strong><span>{ch} · {role}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="carte" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="ligne-titre" style={{ marginBottom: 0 }}>
            <h2>{suggestions === 'apres' ? (base ? `Ce que tu pouvais jouer après ${nomAccord(base)}` : 'Et ensuite ?') : 'Et ensuite ?'}</h2>
            <div className="segment">
              {([['affiche', 'Affiché'], ['apres', 'Après mon essai'], ['masque', 'Masqué']] as [ModeSuggestions, string][]).map(([m, n]) => (
                <button key={m} aria-pressed={suggestions === m} onClick={() => onChanger({ clavierSuggestions: m })}>{n}</button>
              ))}
            </div>
          </div>
          {suggestions === 'masque' && <p className="aide" style={{ fontSize: 14 }}>Suggestions masquées : joue librement, seul le nom des accords s’affiche.</p>}
          {suggestions !== 'masque' && !suites && <p className="aide" style={{ fontSize: 14 }}>{suggestions === 'apres' ? 'Joue deux accords : tu verras ensuite ce que tu aurais pu jouer après le premier, et si ton choix en faisait partie.' : 'Joue un accord pour voir où aller ensuite.'}</p>}
          {suggestions !== 'masque' && suites && (
            <div className="trois">
              {([['Résoudre', suites.resoudre], ['Surprendre', suites.surprendre], ['Moduler', suites.moduler]] as [string, Suite[]][]).map(([titre, liste]) => (
                <div key={titre} className="pile">
                  <span className="etiquette">{titre}</span>
                  {liste.length ? liste.map((s) => (
                    <button key={s.titre + s.detail} className={`suggestion${memeSuite(s) ? ' juste' : ''}`} onClick={() => jouerSuite(s)}>
                      <strong>{s.titre}{memeSuite(s) ? ' · c’est ce que tu as joué' : ''}</strong><span>{s.detail}</span>
                    </button>
                  )) : <span className="aide">—</span>}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <aside className="colonne-gauche" style={{ flexBasis: 320 }}>
        <section className="carte" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2>Session</h2>
          <div className="ligne-reglage">
            <SelecteurTon libelle="Tonalité" ton={ton} onChoisir={(t) => onChanger({ clavierTon: t })} />
            <button className="puce" aria-pressed={!tonFixe} onClick={() => onChanger({ clavierTon: null })}>Deviner</button>
          </div>
          <label className="case"><input type="checkbox" checked={son} onChange={(e) => onChanger({ clavierSon: e.target.checked })} />Jouer aussi le son dans le navigateur</label>
          <p className="aide">Pédale de sustain : {midi.pedale ? 'enfoncée' : 'relevée'}.{souris.length ? ` ${souris.length} touche${souris.length > 1 ? 's' : ''} choisie${souris.length > 1 ? 's' : ''} à la souris.` : ''}</p>
          {souris.length > 0 && <button className="bouton petit" onClick={() => setSouris([])}>Relâcher les touches cliquées</button>}
        </section>
        <section className="carte" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2>Garder cette idée</h2>
          <p className="aide" style={{ fontSize: 13 }}>Les {Math.min(8, historique.length) || 8} derniers accords, avec les notes exactes que tu as jouées.</p>
          <button className="bouton secondaire" disabled={!historique.length}
            onClick={() => onGarder(`Au clavier en ${nomTonCourt(ton)}`, `Joué le ${new Date().toLocaleDateString('fr-FR')}`, historique.slice(-8).map((h) => ({ nom: nomAccord(h.a), midis: h.midis })))}>Garder dans le carnet</button>
          <button className="bouton" disabled={!historique.length} onClick={() => exporterAccords(`Au clavier en ${nomTon(ton)}`, historique.slice(-8).map((h) => h.midis))}>Exporter en MIDI pour Cubase</button>
          <button className="bouton petit" disabled={!historique.length} onClick={() => { setHistorique([]); setDevine(null); }}>Effacer l’historique</button>
        </section>
      </aside>
    </div>
  );
}
