'use client';

// Application complète. Elle ne s'affiche que dans le navigateur, car elle lit l'état enregistré (localStorage)
// et joue du son avec WebAudio : pendant le prérendu, c'est le squelette de la page qui est envoyé.
import { use, useCallback, useMemo, useState } from 'react';
import { browser } from 'react-dom';
import { useEtat, type Vue } from '@/lib/etat';
import {
  accordsDe, armure, aUneNotePres, degres, epeler, gammeDe, midisAccord, midisGamme, modesDe, nomNote, pcDe,
  titreGamme, tonalitesVoisines, type Suggestion, type Tonique,
} from '@/lib/theorie/moteur';
import { jouerAccord, jouerGamme, jouerSuite } from '@/lib/audio';
import { fichierMidi, nomDeFichier, telecharger, type EvenementMidi } from '@/lib/midi';
import { CercleQuintes } from './CercleQuintes';
import { Clavier } from './Clavier';
import { FicheGamme } from './FicheGamme';
import { Portee } from './Portee';
import { Accords } from './Accords';
import { EtEnsuite } from './EtEnsuite';
import { SelecteurGamme } from './SelecteurGamme';
import { VueNotes } from './VueNotes';
import { VueProgression } from './VueProgression';
import { VueModulations } from './atelier/VueModulations';
import { VuePalette } from './atelier/VuePalette';
import { VueClavier } from './atelier/VueClavier';
import { Carnet } from './atelier/Carnet';
import { VueEcole } from './ecole/VueEcole';
import { VueReseau } from './atelier/VueReseau';
import { nouvelElement } from './atelier/Communs';

const VUES: [Vue, string][] = [['gammes', 'Gammes'], ['notes', 'Trouver par les notes'], ['progression', 'Progression'], ['modulations', 'Modulations'], ['palette', 'Palette'], ['clavier', 'Au clavier'], ['reseau', 'Réseau'], ['ecole', 'École']];
const ATELIER: Vue[] = ['modulations', 'palette', 'clavier', 'reseau', 'ecole'];

export default function Quintes() {
  use(browser("L'état de l'application est enregistré dans le navigateur."));
  const [etat, maj] = useEtat();
  const [selecteur, setSelecteur] = useState(false);
  const [carnetOuvert, setCarnetOuvert] = useState(false);
  const fermerCarnet = useCallback(() => setCarnetOuvert(false), []);
  const { ton, septiemes } = etat;
  const gamme = gammeDe(etat.gammeId);
  const notes = useMemo(() => epeler(ton, gamme.formule), [ton, gamme]);
  const F = useMemo(() => degres(gamme.formule), [gamme]);
  const arm = useMemo(() => armure(ton, gamme), [ton, gamme]);
  const accords = useMemo(() => accordsDe(gamme, notes, septiemes), [gamme, notes, septiemes]);
  const indexAccord = Math.min(etat.accord, accords.length - 1);
  const accord = accords[indexAccord];
  const proches = useMemo(() => aUneNotePres(ton, gamme), [ton, gamme]);
  const tonPc = pcDe(ton);

  const choisirTon = (t: Tonique, gammeId?: string) => maj({ ton: t, accord: 0, ...(gammeId ? { gammeId } : {}) });
  const choisirSuggestion = (s: Suggestion) => maj({ ton: s.ton, gammeId: s.gammeId, accord: 0 });
  const fermer = useCallback(() => setSelecteur(false), []);

  const garder = (titre: string, detail: string, accords: { nom: string; midis: number[] }[]) => maj({ carnet: [nouvelElement(titre, detail, accords), ...etat.carnet].slice(0, 200) });
  const versProgression = (accordsP: { nom: string; chiffre: string; pcs: number[]; midis: number[] }[]) => {
    const p = [...accordsP, ...Array(Math.max(0, 8 - accordsP.length)).fill(null)];
    while (p.length % 4) p.push(null);
    maj({ vue: 'progression', progression: p, mesure: 0 });
  };

  const exporter = () => {
    const titre = titreGamme(ton, gamme);
    if (etat.vue === 'progression') {
      const ev: EvenementMidi[] = [];
      etat.progression.forEach((a, i) => { if (a) ev.push({ debut: i * 4, duree: 4, notes: a.midis }); });
      telecharger(fichierMidi(ev, 90, `Progression en ${titre}`), `Progression ${nomDeFichier(titre)}.mid`);
      return;
    }
    const m = midisGamme(gamme, tonPc), montee = m.concat(m.slice(0, -1).reverse());
    const ev: EvenementMidi[] = montee.map((n, i) => ({ debut: i * 0.5, duree: 0.5, notes: [n] }));
    const depart = Math.ceil((montee.length * 0.5) / 4) * 4 + 4;
    accords.forEach((a, i) => ev.push({ debut: depart + i * 2, duree: 2, notes: midisAccord(notes, a.membres) }));
    telecharger(fichierMidi(ev, 90, titre), `${nomDeFichier(titre)}.mid`);
  };

  return (
    <>
      <header className="entete">
        <span className="logo">Quintes</span>
        <nav className="navigation" aria-label="Sections">
          {VUES.map(([v, nom]) => <button key={v} aria-pressed={etat.vue === v} onClick={() => maj({ vue: v })}>{nom}</button>)}
        </nav>
        <span className="espace" />
        <button className="bouton" onClick={() => setCarnetOuvert(true)}>Carnet{etat.carnet.length ? ` · ${etat.carnet.length}` : ''}</button>
        {!ATELIER.includes(etat.vue) && <button className="bouton" onClick={exporter} disabled={etat.vue === 'notes' || (etat.vue === 'progression' && !etat.progression.some(Boolean))}
          title={etat.vue === 'progression' ? 'La progression, une mesure par accord' : 'La gamme, puis ses accords'}>
          Exporter en MIDI
        </button>}
      </header>

      {etat.vue === 'gammes' && (
        <div className="page">
          <aside className="colonne-gauche">
            <CercleQuintes ton={ton} gammeId={gamme.id} armure={arm} onChoisir={(t, id) => choisirTon(t, id)} />
            <Clavier notes={notes} degres={F} accordPcs={accord ? accord.membres.map((k) => notes[k].pc) : []} onJouer={(m) => jouerSuite([m])} />
          </aside>
          <main className="colonne-droite">
            <FicheGamme ton={ton} gamme={gamme} dieses={etat.dieses}
              onEcouter={() => jouerGamme(midisGamme(gamme, tonPc))} onChanger={() => setSelecteur(true)}
              onTonique={(t) => choisirTon(t)} onDieses={() => maj({ dieses: !etat.dieses })} />
            <Portee ton={ton} notes={notes} degres={F} armure={arm} accord={accord} />
            <Accords accords={accords} actif={indexAccord} septiemes={septiemes} onSeptiemes={() => maj({ septiemes: !septiemes })}
              onChoisir={(k) => { maj({ accord: k }); jouerAccord(midisAccord(notes, accords[k].membres)); }} />
            <EtEnsuite lumineux={proches.lumineux} sombre={proches.sombre} tonalites={tonalitesVoisines(ton, gamme)} modes={modesDe(gamme, notes)} onChoisir={choisirSuggestion} />
          </main>
        </div>
      )}

      {etat.vue === 'notes' && (
        <VueNotes selection={etat.selection} dieses={etat.dieses} onSelection={(s) => maj({ selection: s })}
          onOuvrir={(t, id) => maj({ vue: 'gammes', ton: t, gammeId: id, accord: 0 })} />
      )}

      {etat.vue === 'progression' && (
        <VueProgression ton={ton} gamme={gamme} septiemes={septiemes} progression={etat.progression} mesure={etat.mesure}
          onProgression={(p, m) => maj({ progression: p, ...(m !== undefined ? { mesure: m } : {}) })} onMesure={(m) => maj({ mesure: m })}
          onChangerGamme={() => setSelecteur(true)} />
      )}

      {etat.vue === 'modulations' && (
        <VueModulations de={etat.modDe} vers={etat.modVers} choix={etat.modChemin} filtre={etat.modFiltre}
          onChanger={(m) => maj(m)} onGarder={garder} onProgression={versProgression} />
      )}

      {etat.vue === 'palette' && (
        <VuePalette ton={etat.palTon} choix={etat.palChoix} onChanger={(m) => maj(m)} onGarder={garder} onProgression={versProgression} />
      )}

      {etat.vue === 'clavier' && (
        <VueClavier tonFixe={etat.clavierTon} tonDefaut={etat.palTon} suggestions={etat.clavierSuggestions} son={etat.clavierSon}
          onChanger={(m) => maj(m)} onGarder={garder} />
      )}

      {etat.vue === 'reseau' && (
        <VueReseau r={etat.reseau} onReseau={(m) => maj({ reseau: { ...etat.reseau, ...m } })} onGarder={garder} onProgression={versProgression} />
      )}

      {etat.vue === 'ecole' && (
        <VueEcole ecole={etat.ecole} onEcole={(e) => maj({ ecole: { ...etat.ecole, ...e } })} onVoir={(v) => maj({ vue: v })} />
      )}

      {carnetOuvert && <Carnet carnet={etat.carnet} onCarnet={(c) => maj({ carnet: c })} onFermer={fermerCarnet} />}

      {selecteur && (
        <SelecteurGamme gammeId={gamme.id} tonPc={tonPc} nomTonique={nomNote(ton)} onFermer={fermer}
          onChoisir={(id) => { maj({ gammeId: id, accord: 0 }); setSelecteur(false); }} />
      )}
    </>
  );
}
