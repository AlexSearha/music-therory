import { useMemo } from 'react';
import { distanceQuintes, modulations, nomTon, nomTonCourt, type Chemin, type Ton } from '@/lib/theorie/harmonie';
import { jouerAccords } from '@/lib/audio';
import { Lecture } from '../Icones';
import { MiniCercle, SelecteurTon, exporterAccords, midisDe, voicer } from './Communs';

interface Props {
  de: Ton; vers: Ton; choix: string; filtre: string;
  onChanger: (m: { modDe?: Ton; modVers?: Ton; modChemin?: string; modFiltre?: string }) => void;
  onGarder: (titre: string, detail: string, accords: { nom: string; midis: number[] }[]) => void;
  onProgression: (accords: { nom: string; chiffre: string; pcs: number[]; midis: number[] }[]) => void;
}

const FILTRES: [string, string][] = [['tous', 'Tous'], ['doux', 'Doux'], ['dramatique', 'Dramatiques'], ['cinema', 'Cinéma']];

/** Aller d'une tonalité à l'autre : tous les chemins, joués et expliqués, avec la conduite des voix. */
export function VueModulations({ de, vers, choix, filtre, onChanger, onGarder, onProgression }: Props) {
  const chemins = useMemo(() => modulations(de, vers), [de, vers]);
  const visibles = chemins.filter((c) => filtre === 'tous' || c.famille === filtre);
  const chemin: Chemin | undefined = visibles.find((c) => c.id === choix) ?? visibles[0] ?? chemins[0];
  const voix = chemin ? voicer(chemin.etapes.map((e) => e.a)) : [];
  const dist = distanceQuintes(de, vers);
  const notesCommunes = Math.max(0, 7 - Math.min(dist, 7));
  const loin = dist === 0 ? 'Même armure : tonalités relatives, toutes les notes en commun.' : dist <= 1 ? 'Tonalités voisines : presque toutes les notes en commun, la modulation est douce.' : dist <= 3 ? 'Tonalités moyennement éloignées : un pivot ou une dominante suffit.' : 'Tonalités éloignées : les chemins doux passent par un accord pivot ou une enharmonie ; les chemins brusques font sentir le saut.';
  const jouer = (lent = false) => jouerAccords(midisDe(voix), lent ? 1.8 : 1.15);

  return (
    <div className="page">
      <aside className="colonne-gauche">
        <section className="carte" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h1 className="titre-serif" style={{ margin: 0, fontSize: 22 }}>Aller d’une tonalité à l’autre</h1>
          <div className="de-vers">
            <SelecteurTon libelle="De" ton={de} onChoisir={(t) => onChanger({ modDe: t, modChemin: '' })} />
            <button className="bouton-icone" aria-label="Inverser" title="Inverser" onClick={() => onChanger({ modDe: vers, modVers: de, modChemin: '' })}>⇄</button>
            <SelecteurTon libelle="Vers" ton={vers} onChoisir={(t) => onChanger({ modVers: t, modChemin: '' })} />
          </div>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            <MiniCercle de={de} vers={vers} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <strong style={{ fontSize: 15 }}>{dist === 0 ? 'Même armure' : `${dist} quinte${dist > 1 ? 's' : ''} d’écart`}{dist > 0 && dist <= 7 ? ` · ${notesCommunes} notes communes sur 7` : ''}</strong>
              <span className="aide" style={{ fontSize: 13 }}>{loin}</span>
            </div>
          </div>
          <div className="groupe-puces" aria-label="Filtrer les chemins">
            {FILTRES.map(([f, nom]) => (
              <button key={f} className="puce" aria-pressed={filtre === f} onClick={() => onChanger({ modFiltre: f })}>
                {nom}{f === 'tous' ? ` · ${chemins.length}` : ''}
              </button>
            ))}
          </div>
        </section>
        <div className="pile" style={{ gap: 8 }}>
          {!chemins.length && <p className="aide" style={{ fontSize: 14 }}>Choisis deux tonalités différentes.</p>}
          {chemins.length > 0 && !visibles.length && <p className="aide" style={{ fontSize: 14 }}>Aucun chemin de ce type entre ces deux tonalités.</p>}
          {visibles.map((c) => (
            <button key={c.id} className="carte-chemin" aria-pressed={c.id === chemin?.id} onClick={() => { onChanger({ modChemin: c.id }); jouerAccords(midisDe(voicer(c.etapes.map((e) => e.a))), 1.15); }}>
              <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline' }}>
                <strong style={{ fontSize: 15 }}>{c.nom}</strong>
                <span style={{ fontSize: 12, color: 'var(--sable)', whiteSpace: 'nowrap' }}>{c.couleur}</span>
              </span>
              <span className="aide" style={{ fontSize: 13 }}>{c.resume}</span>
              <span style={{ fontSize: 13, color: 'var(--clair)' }}>{c.etapes.map((e) => e.nom.split(' = ')[0]).join('  →  ')}</span>
            </button>
          ))}
        </div>
      </aside>

      {chemin && (
        <main className="colonne-droite">
          <section className="carte" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="ligne-titre" style={{ alignItems: 'flex-start', marginBottom: 0 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxWidth: 640, flex: 1 }}>
                <span className="etiquette">{chemin.type}</span>
                <h2 className="titre-serif" style={{ fontSize: 28 }}>{chemin.nom}</h2>
                <p style={{ margin: 0, color: 'var(--clair)' }}>{chemin.explication}</p>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button className="bouton principal" onClick={() => jouer()}><Lecture />Écouter</button>
                <button className="bouton" onClick={() => jouer(true)}>Plus lent</button>
              </div>
            </div>

            <div className="etapes">
              {chemin.etapes.map((e, i) => (
                <button key={i} className="etape" aria-pressed={!!e.pivot} onClick={() => jouerAccords([midisDe(voix)[i]], 1.6)} title="Écouter cet accord">
                  <span style={{ fontSize: 19, fontWeight: 600 }}>{e.nom}</span>
                  <span className="aide">{nomTonCourt(de)} : <span style={{ color: 'var(--texte)' }}>{e.de}</span></span>
                  <span className="aide">{nomTonCourt(vers)} : <span style={{ color: 'var(--texte)' }}>{e.vers}</span></span>
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, alignItems: 'baseline' }}>
                <h3 style={{ margin: 0, fontSize: 15 }}>Conduite des voix</h3>
                <span className="aide"><span className="pastille" style={{ background: 'var(--accent-moyen)', border: '1px solid var(--accent)', verticalAlign: -1 }} /> la voix bouge · sans quintes ni octaves parallèles</span>
              </div>
              <div className="defile">
                <table className="voix">
                  <tbody>
                    {[3, 2, 1, 0].map((v) => (
                      <tr key={v}>
                        <th scope="row">{['Basse', 'Ténor', 'Alto', 'Soprano'][v]}</th>
                        {voix.map((x, i) => {
                          const bouge = i > 0 && x[v].midi !== voix[i - 1][v].midi;
                          return <td key={i} className={bouge ? 'bouge' : ''}>{x[v].nom}<small>{Math.floor(x[v].midi / 12) - 1}</small></td>;
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="deux">
              <div className="encart"><div className="etiquette">Pourquoi ça marche</div><p>{chemin.pourquoi}</p></div>
              <div className="encart"><div className="etiquette">À essayer</div><p>{chemin.essai}</p></div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 14, borderTop: '1px solid var(--bord)' }}>
              <button className="bouton secondaire" onClick={() => onGarder(`${chemin.nom}`, `${nomTon(de)} → ${nomTon(vers)}`, chemin.etapes.map((e, i) => ({ nom: e.nom.split(' = ')[0], midis: midisDe(voix)[i] })))}>Garder dans le carnet</button>
              <button className="bouton" onClick={() => exporterAccords(`${nomTon(de)} vers ${nomTon(vers)} - ${chemin.nom}`, midisDe(voix))}>Exporter en MIDI pour Cubase</button>
              <button className="bouton" onClick={() => onProgression(chemin.etapes.map((e, i) => ({ nom: e.nom.split(' = ')[0], chiffre: e.de !== '—' ? e.de : e.vers, pcs: [...new Set(midisDe(voix)[i].map((m) => m % 12))], midis: midisDe(voix)[i] })))}>Ouvrir dans Progression</button>
            </div>
          </section>
        </main>
      )}
    </div>
  );
}

