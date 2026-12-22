import { useMemo } from 'react';
import { chiffrer, nomAccord, notesAccord, palette, type Ton } from '@/lib/theorie/harmonie';
import { jouerAccords } from '@/lib/audio';
import { Lecture } from '../Icones';
import { SelecteurTon, exporterAccords, midisDe, voicer } from './Communs';

interface Props {
  ton: Ton; choix: string;
  onChanger: (m: { palTon?: Ton; palChoix?: string }) => void;
  onGarder: (titre: string, detail: string, accords: { nom: string; midis: number[] }[]) => void;
  onProgression: (accords: { nom: string; chiffre: string; pcs: number[]; midis: number[] }[]) => void;
}

/** Les accords hors de la gamme qui sonnent bien : emprunts, chromatiques, médiantes, transformations. */
export function VuePalette({ ton, choix, onChanger, onGarder, onProgression }: Props) {
  const familles = useMemo(() => palette(ton), [ton]);
  const toutes = familles.flatMap((f) => f.couleurs.map((c) => ({ ...c, famille: f.famille })));
  const c = toutes.find((x) => x.id === choix) ?? toutes[0];
  const phrase = voicer(c.phrase);
  const seul = voicer([c.a]);
  const ecouter = (id: string) => {
    const x = toutes.find((y) => y.id === id);
    if (x) jouerAccords(midisDe(voicer([x.a])), 1.6);
    onChanger({ palChoix: id });
  };
  return (
    <div className="page">
      <main className="colonne-droite" style={{ flexBasis: 640 }}>
        <div className="ligne-titre" style={{ alignItems: 'flex-end' }}>
          <div>
            <h1 className="titre-serif" style={{ margin: 0, fontSize: 26 }}>Couleurs hors de la gamme</h1>
            <p className="aide" style={{ fontSize: 14, marginTop: 4 }}>Les accords qui sortent de la tonalité sans la perdre. Clique pour écouter, puis vois où ils mènent.</p>
          </div>
          <SelecteurTon libelle="Tonalité" ton={ton} onChoisir={(t) => onChanger({ palTon: t })} />
        </div>
        {familles.map((f) => (
          <section key={f.titre} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px', alignItems: 'baseline' }}>
              <h2 style={{ margin: 0, fontSize: 16 }}>{f.titre}</h2>
              <span className="aide" style={{ fontSize: 13 }}>{f.aide}</span>
            </div>
            <div className="couleurs">
              {f.couleurs.map((x) => (
                <button key={x.id} className="couleur" aria-pressed={x.id === c.id} onClick={() => ecouter(x.id)}>
                  <span style={{ display: 'flex', justifyContent: 'space-between', gap: 6, alignItems: 'baseline' }}>
                    <strong style={{ fontSize: 17 }}>{x.nom}</strong><span className="aide">{x.chiffre}</span>
                  </span>
                  <span style={{ fontSize: 13, color: 'var(--sable)' }}>{x.couleur}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </main>

      <aside className="carte detail-couleur">
        <span className="etiquette">{c.famille}</span>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
          <h2 className="titre-serif" style={{ fontSize: 30 }}>{c.nom}</h2>
          <span className="aide" style={{ fontSize: 14 }}>{c.chiffre}</span>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {notesAccord(c.a).map((n, i) => <span key={i} className="note-ronde">{n}</span>)}
        </div>
        <p style={{ margin: 0, color: 'var(--clair)' }}>{c.texte}</p>
        <div className="encart" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span className="etiquette">Dans une phrase</span>
          <span style={{ fontSize: 16, fontWeight: 600, color: 'var(--accent-clair)' }}>{c.phrase.map(nomAccord).join(' → ')}</span>
          <span className="aide" style={{ fontSize: 13 }}>{c.resolution}</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button className="bouton principal" onClick={() => jouerAccords(midisDe(phrase), 1.15)}><Lecture />Écouter la phrase</button>
          <button className="bouton" onClick={() => jouerAccords(midisDe(seul), 1.8)}>L’accord seul</button>
        </div>
        <button className="bouton secondaire" onClick={() => onProgression(c.phrase.map((a, i) => ({ nom: nomAccord(a), chiffre: chiffrer(a, ton), pcs: [...new Set(midisDe(phrase)[i].map((m) => m % 12))], midis: midisDe(phrase)[i] })))}>Mettre la phrase dans Progression</button>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button className="bouton petit" onClick={() => onGarder(`${c.nom} (${c.couleur.toLowerCase()})`, `Palette · ${c.famille}`, c.phrase.map((a, i) => ({ nom: nomAccord(a), midis: midisDe(phrase)[i] })))}>Garder dans le carnet</button>
          <button className="bouton petit" onClick={() => exporterAccords(`${c.nom} - phrase`, midisDe(phrase))}>Exporter en MIDI</button>
        </div>
      </aside>
    </div>
  );
}
