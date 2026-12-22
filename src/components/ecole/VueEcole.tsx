import { useCallback, useEffect, useMemo, useState } from 'react';
import type { EtatEcole, Vue } from '@/lib/etat';
import { jouerAccords } from '@/lib/audio';
import { useClavierMidi } from '@/lib/clavierMidi';
import type { Question } from '@/lib/ecole/commun';
import { choisirType, genererQuestion, noter, statVide, taux, TYPES_OREILLE, TYPES_ORCHESTRE, type Stats } from '@/lib/ecole/progres';
import { Lecture } from '../Icones';
import { PorteeEcole } from './PorteeEcole';

interface Props { ecole: EtatEcole; onEcole: (e: Partial<EtatEcole>) => void; onVoir: (v: Vue) => void }
interface Reponse { choix: string; juste: boolean; message?: string }
const LONGUEUR = 10;
const mod12 = (x: number) => ((x % 12) + 12) % 12;

/** L'École : séances courtes d'exercices d'oreille ou d'orchestration, le niveau suit tes réussites. */
export function VueEcole({ ecole, onEcole, onVoir }: Props) {
  const types = ecole.onglet === 'oreille' ? TYPES_OREILLE : TYPES_ORCHESTRE;
  const choisis = ecole.onglet === 'oreille' ? ecole.typesOreille : ecole.typesOrchestre;
  const [question, setQuestion] = useState<Question | null>(null);
  const [reponse, setReponse] = useState<Reponse | null>(null);
  const [seance, setSeance] = useState({ n: 0, justes: 0, fin: false });

  const nouvelle = useCallback((stats: Stats, precedent?: string) => {
    const t = choisirType(choisis.length ? choisis : types.map((x) => x.id), stats, precedent);
    const q = genererQuestion(t, (stats[t] ?? statVide()).niveau);
    setQuestion(q); setReponse(null);
    if (q.ecoute && ecole.onglet === 'oreille') setTimeout(() => jouerAccords(q.ecoute!, 1.1), 120);
  }, [choisis, types, ecole.onglet]);

  const demarrer = () => { setSeance({ n: 1, justes: 0, fin: false }); nouvelle(ecole.stats); };
  const repondre = useCallback((id: string) => {
    if (!question || reponse) return;
    const juste = question.bonnes.includes(id);
    const { stats, message } = noter(ecole.stats, question.type, juste);
    onEcole({ stats });
    setReponse({ choix: id, juste, message });
    setSeance((s) => ({ ...s, justes: s.justes + (juste ? 1 : 0) }));
  }, [question, reponse, ecole.stats, onEcole]);
  const suivante = useCallback(() => {
    if (seance.n >= LONGUEUR) { setSeance((s) => ({ ...s, fin: true })); setQuestion(null); return; }
    setSeance((s) => ({ ...s, n: s.n + 1 }));
    nouvelle(ecole.stats, question?.type);
  }, [seance.n, nouvelle, ecole.stats, question]);

  // Entrée : question suivante ; chiffres : choisir une réponse
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea')) return;
      if (e.key === 'Enter' && reponse) { e.preventDefault(); suivante(); }
      const k = Number(e.key);
      if (question && !reponse && k >= 1 && k <= question.options.length) repondre(question.options[k - 1].id);
    };
    document.addEventListener('keydown', touche);
    return () => document.removeEventListener('keydown', touche);
  }, [question, reponse, suivante, repondre]);

  // réponse au clavier MIDI : l'accord joué est comparé à l'accord demandé
  const midi = useClavierMidi({});
  const attendu = question?.cible !== undefined && question.ecoute ? question.ecoute[question.cible] : null;
  const joue = useMemo(() => [...new Set(midi.enfoncees.map(mod12))].sort((a, b) => a - b).join(','), [midi.enfoncees]);
  useEffect(() => {
    if (!attendu || reponse || midi.enfoncees.length < 3) return;
    const cle = [...new Set(attendu.map(mod12))].sort((a, b) => a - b).join(',');
    const id = setTimeout(() => repondre(joue === cle ? question!.bonnes[0] : '__clavier'), 250);
    return () => clearTimeout(id);
  }, [joue, attendu, reponse, midi.enfoncees.length, repondre, question]);

  const changerOnglet = (o: 'oreille' | 'orchestre') => { onEcole({ onglet: o }); setQuestion(null); setReponse(null); setSeance({ n: 0, justes: 0, fin: false }); };
  const basculerType = (id: string) => {
    const cle = ecole.onglet === 'oreille' ? 'typesOreille' : 'typesOrchestre';
    const liste = choisis.includes(id) ? choisis.filter((x) => x !== id) : [...choisis, id];
    onEcole({ [cle]: liste.length ? liste : choisis });
  };
  const etatOption = (id: string) => (!reponse ? '' : question!.bonnes.includes(id) ? 'bonne' : id === reponse.choix ? 'fausse' : 'eteinte');

  return (
    <div className="page">
      <aside className="colonne-gauche" style={{ flexBasis: 340 }}>
        <section className="carte" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h1 className="titre-serif" style={{ margin: 0, fontSize: 24 }}>École</h1>
          <div className="segment">
            <button aria-pressed={ecole.onglet === 'oreille'} onClick={() => changerOnglet('oreille')}>Oreille</button>
            <button aria-pressed={ecole.onglet === 'orchestre'} onClick={() => changerOnglet('orchestre')}>Orchestration</button>
          </div>
          <div className="pile" style={{ gap: 6 }}>
            {types.map((t) => {
              const s = ecole.stats[t.id], r = taux(s);
              return (
                <label key={t.id} className="type-exercice">
                  <input type="checkbox" checked={choisis.includes(t.id)} onChange={() => basculerType(t.id)} />
                  <span style={{ flex: 1 }}><strong>{t.nom}</strong><span className="aide">{t.aide}</span></span>
                  <span className="score">{s ? `niv. ${s.niveau}` : 'niv. 1'}<span className="aide">{r === null ? '—' : `${Math.round(r * 100)} %`}</span></span>
                </label>
              );
            })}
          </div>
          <button className="bouton principal" onClick={demarrer}>{seance.n && !seance.fin ? 'Recommencer une séance' : `Séance de ${LONGUEUR} questions`}</button>
          <p className="aide">{ecole.onglet === 'oreille'
            ? 'Les exercices reviennent plus souvent sur ce que tu rates. Le niveau monte après 7 bonnes réponses sur 8. Raccourcis : 1, 2, 3… pour répondre, Entrée pour continuer.'
            : 'Tessitures : repères usuels des traités, en sons réels ; tes banques de sons vont parfois plus loin. Octaves : do4 = do central (do3 en notation française).'}</p>
        </section>
      </aside>

      <main className="colonne-droite">
        {!question && !seance.fin && (
          <section className="carte accueil-ecole">
            <h2 className="titre-serif" style={{ fontSize: 26 }}>{ecole.onglet === 'oreille' ? 'Entraîner ton oreille' : 'Apprendre l’orchestre'}</h2>
            <p className="aide" style={{ fontSize: 15 }}>{ecole.onglet === 'oreille'
              ? 'Cadences, degrés, couleurs et modulations, tirés au hasard dans toutes les tonalités et joués à quatre voix. Choisis les types à gauche, puis lance une séance de dix questions.'
              : 'Tessitures et registres, instruments transpositeurs, et conducteurs où une faute s’est glissée. Les questions changent à chaque fois.'}</p>
            <button className="bouton principal" style={{ alignSelf: 'flex-start' }} onClick={demarrer}>Commencer</button>
          </section>
        )}

        {seance.fin && (
          <section className="carte accueil-ecole">
            <h2 className="titre-serif" style={{ fontSize: 26 }}>{seance.justes} / {LONGUEUR}</h2>
            <p className="aide" style={{ fontSize: 15 }}>{seance.justes >= 8 ? 'Très solide. Les niveaux montent tout seuls quand tu enchaînes les bonnes réponses.' : seance.justes >= 5 ? 'Bien. Les types où tu hésites reviendront plus souvent à la prochaine séance.' : 'C’est en ratant qu’on apprend : relis les explications, puis relance une séance.'}</p>
            <button className="bouton principal" style={{ alignSelf: 'flex-start' }} onClick={demarrer}>Nouvelle séance</button>
          </section>
        )}

        {question && (
          <section className="carte question" aria-live="polite">
            <div className="ligne-titre" style={{ marginBottom: 0 }}>
              <span className="etiquette">Question {seance.n} / {LONGUEUR} · {seance.justes} juste{seance.justes > 1 ? 's' : ''}</span>
              <span className="etiquette">{[...TYPES_OREILLE, ...TYPES_ORCHESTRE].find((t) => t.id === question.type)?.nom} · niveau {(ecole.stats[question.type] ?? statVide()).niveau}</span>
            </div>
            <h2 className="titre-serif" style={{ fontSize: 24 }}>{question.consigne}</h2>
            {question.contexte && <p className="aide" style={{ fontSize: 14, margin: 0 }}>{question.contexte}</p>}

            {question.ecoute && (
              <div className="ligne-boutons">
                <button className="bouton principal" onClick={() => jouerAccords(question.ecoute!, 1.1)}><Lecture />Écouter</button>
                {question.ecoute.length > 1 && <button className="bouton" onClick={() => jouerAccords(question.ecoute!, 1.8)}>Plus lent</button>}
                {question.cible !== undefined && <button className="bouton" onClick={() => jouerAccords([question.ecoute![question.cible!]], 1.8)}>L’accord demandé seul</button>}
                {question.reference && <button className="bouton" onClick={() => jouerAccords([question.reference!], 1.6)}>La tonique</button>}
              </div>
            )}

            {question.portee && <PorteeEcole {...question.portee} />}

            {question.conducteur && (
              <div className="defile">
                <table className="conducteur">
                  <thead><tr><th scope="col">Instrument</th><th scope="col">Son réel</th><th scope="col">Écrit dans la partie</th><th scope="col">Nuance</th></tr></thead>
                  <tbody>
                    {question.conducteur.map((l) => (
                      <tr key={l.id} className={etatOption(l.id)}><th scope="row">{l.instrument}</th><td>{l.reel}</td><td>{l.ecrit}</td><td>{l.nuance}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="options">
              {question.options.map((o, i) => (
                <button key={o.id} className={`option ${etatOption(o.id)}`} disabled={!!reponse} onClick={() => repondre(o.id)}>
                  <span className="touche-num" aria-hidden="true">{i + 1}</span>{o.texte}
                </button>
              ))}
            </div>
            {attendu && !reponse && midi.etat === 'connecte' && <p className="aide">Ou joue l’accord demandé sur ton clavier.</p>}

            {reponse && (
              <div className={`verdict ${reponse.juste ? 'juste' : 'faux'}`}>
                <strong>{reponse.juste ? 'Juste.' : reponse.choix === '__clavier' ? 'Ce n’est pas l’accord joué au clavier.' : 'Pas tout à fait.'}</strong>
                {reponse.message && <span className="niveau">{reponse.message}</span>}
                <p>{question.explication}</p>
                <div className="ligne-boutons">
                  <button className="bouton principal" onClick={suivante}>{seance.n >= LONGUEUR ? 'Voir le résultat' : 'Question suivante'}</button>
                  {question.ecoute && <button className="bouton" onClick={() => jouerAccords(question.ecoute!, 1.1)}>Réécouter</button>}
                  {question.voir && <button className="bouton" onClick={() => onVoir(question.voir!.vue)}>{question.voir.libelle}</button>}
                </div>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
