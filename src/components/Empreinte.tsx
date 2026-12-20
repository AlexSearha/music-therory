import type { Gamme } from '@/lib/theorie/catalogue';
import { empreinte, type EtatCase } from '@/lib/theorie/moteur';

const FOND: Record<EtatCase, string> = { tonique: 'var(--accent)', note: 'var(--sable)', couleur: 'var(--accent-clair)', quart: 'var(--quart)', vide: 'var(--panneau2)' };

/** Les 12 demi-tons à partir de la tonique, cases allumées = notes de la gamme. */
export function Empreinte({ gamme }: { gamme: Gamme }) {
  return (
    <div className="empreinte" role="img" aria-label={`Notes de la gamme : ${empreinte(gamme).filter((c) => c.etat !== 'vide').map((c) => c.texte).join(', ')}`}>
      {empreinte(gamme).map((c, i) => (
        <div key={i} style={{ background: FOND[c.etat], color: c.etat === 'vide' ? '#5f5c55' : 'var(--sur-accent)' }}>{c.texte}</div>
      ))}
    </div>
  );
}

/** Version miniature pour les listes. */
export function MiniEmpreinte({ gamme }: { gamme: Gamme }) {
  return (
    <span className="mini" aria-hidden="true">
      {empreinte(gamme).map((c, i) => (
        <span key={i} style={{ background: c.etat === 'vide' ? 'var(--bord)' : c.etat === 'tonique' ? 'var(--accent)' : c.etat === 'quart' ? 'var(--quart)' : 'var(--sable)' }} />
      ))}
    </span>
  );
}
