import type { Accord } from '@/lib/theorie/moteur';

const COULEUR_ROLE: Record<string, string> = { Repos: 'var(--repos)', Préparation: 'var(--preparation)', Tension: 'var(--tension)' };

interface Props { accords: Accord[]; actif: number; septiemes: boolean; onChoisir: (k: number) => void; onSeptiemes: () => void }

/** Accords de la gamme, avec leur rôle en mots simples. */
export function Accords({ accords, actif, septiemes, onChoisir, onSeptiemes }: Props) {
  const roles = accords.some((a) => a.role);
  return (
    <section className="carte" aria-labelledby="titre-accords">
      <div className="ligne-titre">
        <h2 id="titre-accords" style={{ flex: 1 }}>Accords de la gamme</h2>
        {roles && (
          <span className="legende" style={{ marginTop: 0 }}>
            <span><i className="pastille" style={{ height: 4, width: 14, background: 'var(--repos)' }} />Repos</span>
            <span><i className="pastille" style={{ height: 4, width: 14, background: 'var(--preparation)' }} />Préparation</span>
            <span><i className="pastille" style={{ height: 4, width: 14, background: 'var(--tension)' }} />Tension</span>
          </span>
        )}
        <button className="bouton petit" aria-pressed={septiemes} onClick={onSeptiemes} style={{ borderColor: septiemes ? 'var(--accent)' : undefined }}>
          Avec la 7e : {septiemes ? 'oui' : 'non'}
        </button>
      </div>
      {accords.length ? (
        <div className="accords">
          {accords.map((a, k) => (
            <button key={k} className="accord" aria-pressed={k === actif} onClick={() => onChoisir(k)}>
              <span className="barre" style={{ background: a.role ? COULEUR_ROLE[a.role] : undefined }} />
              <span className="nom">{a.nom}</span>
              <span className="petit">{a.chiffre}</span>
              {a.role && <span className="petit" style={{ fontSize: 11 }}>{a.role}</span>}
            </button>
          ))}
        </div>
      ) : (
        <p className="aide">Cette gamme ne contient pas d’accord de trois sons classique.</p>
      )}
      <p className="aide" style={{ marginTop: 10 }}>Clique un accord pour l’écouter : il s’affiche sur la portée (clé de fa) et sur le clavier.</p>
    </section>
  );
}
