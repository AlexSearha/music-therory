import { useEffect, useMemo, useRef, useState } from 'react';
import { CATALOGUE, COULEURS, ESSENTIELLES, ORIGINE, ORIGINES, formuleDe, type Gamme } from '@/lib/theorie/catalogue';
import { INDEX, analyse, cleSemis, explorer, gammeDe, midisGamme, ordreOrigine, sansNomUsuel, type Filtres } from '@/lib/theorie/moteur';
import { jouerGamme } from '@/lib/audio';
import { MiniEmpreinte } from './Empreinte';
import { Fermer, Lecture } from './Icones';

interface Props { gammeId: string; tonPc: number; nomTonique: string; onChoisir: (id: string) => void; onFermer: () => void }

const sansAccents = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const aliasAffiche = (g: Gamme) => g.alias || ORIGINE[g.famille] || g.famille;

/** Fenêtre de choix d'une gamme : les plus utilisées, filtres par couleur et origine, recherche, écoute. */
export function SelecteurGamme({ gammeId, tonPc, nomTonique, onChoisir, onFermer }: Props) {
  const [recherche, setRecherche] = useState('');
  const [couleur, setCouleur] = useState<string | null>(null);
  const [origine, setOrigine] = useState<string | null>(null);
  const [sansNom, setSansNom] = useState(false);
  const [avance, setAvance] = useState(false);
  const [taille, setTaille] = useState(7);
  const [filtres, setFiltres] = useState<Filtres>({ chroma: true, secAug: false, quinte: true, tierce: 'toutes', sansNomSeul: false });
  const champ = useRef<HTMLInputElement>(null);

  useEffect(() => {
    champ.current?.focus();
    const echap = (e: KeyboardEvent) => { if (e.key === 'Escape') onFermer(); };
    window.addEventListener('keydown', echap);
    return () => window.removeEventListener('keydown', echap);
  }, [onFermer]);

  const q = sansAccents(recherche.trim());
  const sansFiltre = !q && !couleur && !origine;
  const gammes = useMemo(() => sansFiltre
    ? ESSENTIELLES.map((id) => CATALOGUE.find((g) => g.id === id)!)
    : CATALOGUE.filter((g) => (sansNom || !sansNomUsuel(g))
      && (!couleur || analyse(g).tags.includes(couleur))
      && (!origine || ORIGINE[g.famille] === origine)
      && (!q || sansAccents(`${g.nom} ${g.alias} ${g.famille}`).includes(q))).sort((a, b) => ordreOrigine(a) - ordreOrigine(b)),
  [sansFiltre, sansNom, couleur, origine, q]);

  const exploration = useMemo(() => (avance ? explorer(taille, filtres) : null), [avance, taille, filtres]);

  const lignes: { cle: string; gamme: Gamme; nom: string; alias: string; id: string }[] = exploration
    ? exploration.gardees.slice(0, 80).map((c) => {
      const connues = INDEX[cleSemis(c)], id = connues ? connues[0].id : `perso:${c.join('-')}`;
      return { cle: id, gamme: gammeDe(id), id, nom: connues ? connues.map((x) => x.nom).slice(0, 2).join(' / ') : 'Sans nom', alias: connues ? ORIGINE[connues[0].famille] ?? '' : `Combinaison sans nom : ${formuleDe(c, true).replace(/b/g, '♭').replace(/#/g, '♯')}` };
    })
    : gammes.map((g) => ({ cle: g.id, gamme: g, id: g.id, nom: g.nom, alias: aliasAffiche(g) }));

  const legende = exploration
    ? `${exploration.total} combinaisons de ${taille} notes, ${exploration.gardees.length} gardées${exploration.gardees.length > 80 ? ' (80 premières affichées)' : ''}`
    : sansFiltre ? `Les plus utilisées. Filtre par couleur ou par origine, ou cherche un nom, pour voir les ${CATALOGUE.length} gammes.` : `${gammes.length} gamme${gammes.length > 1 ? 's' : ''}`;

  const filtre = (cle: keyof Filtres, valeur: Filtres[keyof Filtres]) => setFiltres((f) => ({ ...f, [cle]: valeur }));
  const ecouter = (g: Gamme) => jouerGamme(midisGamme(g, tonPc));

  return (
    <div className="voile" onMouseDown={(e) => { if (e.target === e.currentTarget) onFermer(); }}>
      <div className="fenetre" role="dialog" aria-modal="true" aria-labelledby="titre-selecteur">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {avance && <button className="bouton" onClick={() => setAvance(false)}>Retour aux gammes</button>}
          <h2 id="titre-selecteur" className="titre-serif">{avance ? 'Toutes les combinaisons' : 'Choisir une gamme'}</h2>
          <button className="bouton-icone" aria-label="Fermer" onClick={onFermer}><Fermer /></button>
        </div>

        {!avance ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input ref={champ} className="recherche" type="search" value={recherche} onChange={(e) => setRecherche(e.target.value)} aria-label="Chercher une gamme"
              placeholder="Chercher un nom : dorien, hijaz, klezmer, japonaise, Messiaen..." />
            <div className="groupe-puces" role="group" aria-label="Couleur">
              <span className="etiquette">Couleur</span>
              {COULEURS.map((c) => <button key={c} className="puce" aria-pressed={couleur === c} onClick={() => setCouleur(couleur === c ? null : c)}>{c}</button>)}
            </div>
            <div className="groupe-puces" role="group" aria-label="Origine">
              <span className="etiquette">Origine</span>
              {ORIGINES.map((o) => <button key={o} className="puce" aria-pressed={origine === o} onClick={() => setOrigine(origine === o ? null : o)}>{o}</button>)}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p style={{ margin: 0, color: 'var(--clair)' }}>Toutes les combinaisons de notes possibles à partir de la tonique. Celles qui portent un nom connu sont nommées.</p>
            <div className="groupe-puces" role="group" aria-label="Nombre de notes">
              <span className="etiquette" style={{ width: 120 }}>Nombre de notes</span>
              {[5, 6, 7, 8].map((n) => <button key={n} className="puce" aria-pressed={taille === n} onClick={() => setTaille(n)}>{n} notes</button>)}
            </div>
            <div className="groupe-puces" role="group" aria-label="Filtres">
              <span className="etiquette" style={{ width: 120 }}>Garder seulement</span>
              <button className="puce" aria-pressed={filtres.chroma} onClick={() => filtre('chroma', !filtres.chroma)}>Pas trois demi-tons de suite</button>
              <button className="puce" aria-pressed={filtres.secAug} onClick={() => filtre('secAug', !filtres.secAug)}>Sans seconde augmentée</button>
              <button className="puce" aria-pressed={filtres.quinte} onClick={() => filtre('quinte', !filtres.quinte)}>Avec quinte juste</button>
              <button className="puce" aria-pressed={filtres.tierce === 'majeure'} onClick={() => filtre('tierce', filtres.tierce === 'majeure' ? 'toutes' : 'majeure')}>Tierce majeure</button>
              <button className="puce" aria-pressed={filtres.tierce === 'mineure'} onClick={() => filtre('tierce', filtres.tierce === 'mineure' ? 'toutes' : 'mineure')}>Tierce mineure</button>
              <button className="puce" aria-pressed={filtres.sansNomSeul} onClick={() => filtre('sansNomSeul', !filtres.sansNomSeul)}>Sans nom connu</button>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', fontSize: 13, color: 'var(--doux)' }}>
          <span>{legende}</span><span>Le bouton lecture fait entendre la gamme sur {nomTonique}</span>
        </div>

        <div className="liste">
          {lignes.map((l) => (
            <div key={l.cle} className={`ligne-gamme${l.id === gammeId ? ' actif' : ''}`}>
              <button onClick={() => onChoisir(l.id)}>
                <strong>{l.nom}</strong>
                <MiniEmpreinte gamme={l.gamme} />
                <span className="alias">{l.alias}</span>
              </button>
              <button className="bouton-icone" aria-label={`Écouter ${l.nom}`} onClick={() => ecouter(l.gamme)}><Lecture /></button>
            </div>
          ))}
          {lignes.length === 0 && <p className="aide">Aucune gamme ne correspond. Essaie un autre mot ou retire un filtre.</p>}
        </div>

        {!avance && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 20px', alignItems: 'center', paddingTop: 10, borderTop: '1px solid var(--bord)' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--clair)', cursor: 'pointer' }}>
              <input type="checkbox" checked={sansNom} onChange={() => setSansNom(!sansNom)} /> Inclure les modes sans nom usuel
            </label>
            <span className="espace" />
            <button className="bouton" onClick={() => setAvance(true)}>Explorer toutes les combinaisons de notes</button>
          </div>
        )}
      </div>
    </div>
  );
}
