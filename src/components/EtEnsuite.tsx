import type { Suggestion } from '@/lib/theorie/moteur';

interface Props { lumineux: Suggestion[]; sombre: Suggestion[]; tonalites: Suggestion[]; modes: Suggestion[]; onChoisir: (s: Suggestion) => void }

function Colonne({ titre, items, vide, onChoisir }: { titre: string; items: Suggestion[]; vide: string; onChoisir: (s: Suggestion) => void }) {
  return (
    <div>
      <div className="aide" style={{ marginBottom: 8 }}>{titre}</div>
      <div className="pile">
        {items.length ? items.map((s) => (
          <button key={s.nom} className="suggestion" onClick={() => onChoisir(s)}><strong>{s.nom}</strong><span>{s.detail}</span></button>
        )) : <span className="aide" style={{ fontSize: 13 }}>{vide}</span>}
      </div>
    </div>
  );
}

/** Où aller ensuite : une note change, ou on change de tonalité. */
export function EtEnsuite({ lumineux, sombre, tonalites, modes, onChoisir }: Props) {
  const tonale = tonalites.length > 0;
  return (
    <section className="carte" aria-labelledby="titre-ensuite" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <h2 id="titre-ensuite">Et ensuite ?</h2>
      <div className="trois">
        <Colonne titre="Plus lumineux : une note monte" items={lumineux.slice(0, 3)} vide="Rien de connu à une note près." onChoisir={onChoisir} />
        <Colonne titre="Plus sombre : une note descend" items={sombre.slice(0, 3)} vide="Rien de connu à une note près." onChoisir={onChoisir} />
        <Colonne titre={tonale ? 'Changer de tonalité' : 'Mêmes notes, autre tonique'} items={tonale ? tonalites : modes.slice(0, 4)} vide="Pas d'équivalent nommé." onChoisir={onChoisir} />
      </div>
      {tonale && modes.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', paddingTop: 12, borderTop: '1px solid var(--bord)' }}>
          <span className="aide" style={{ marginRight: 4 }}>Mêmes notes, autre point de départ</span>
          {modes.map((m) => <button key={m.nom} className="puce" onClick={() => onChoisir(m)}>{m.nom}</button>)}
        </div>
      )}
    </section>
  );
}
