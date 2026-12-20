# Quintes

Application d'aide à la composition : cycle des quintes, 119 gammes (modes, gammes juives, maqâms arabes avec quarts de ton, ragas, pentatoniques, Messiaen, bebop…), partition avec armure ♯/♭, accords de la gamme, recherche d'une gamme à partir de notes, grille de progression avec modulations, export MIDI.

Next.js 16.5 (App Router), React 19.3, TypeScript. La page est entièrement statique : aucune API, aucune variable d'environnement, aucune donnée envoyée. La dernière gamme choisie et la grille de progression sont gardées dans le navigateur (localStorage).

## Démarrer en local

```bash
npm install
npm run dev        # http://localhost:3000
```

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement avec rechargement à chaud |
| `npm run build` | Compilation de production |
| `npm start` | Lance la version compilée |
| `npm run lint` | ESLint |
| `npm run verifier` | Vérification TypeScript |

## Déployer sur Vercel

**Avec GitHub (conseillé)** : pousse le dossier dans un dépôt GitHub, puis sur vercel.com : *Add New → Project*, importe le dépôt et clique sur *Deploy*. Vercel reconnaît Next.js tout seul, il n'y a rien à régler. Chaque `git push` sur la branche principale redéploie le site ; les autres branches donnent une URL d'aperçu.

**Avec la ligne de commande** :

```bash
npx vercel          # première fois : connexion et création du projet, puis déploiement d'aperçu
npx vercel --prod   # mise en production
```

Pour un nom de domaine personnel : dans le projet Vercel, *Settings → Domains*, puis ajoute chez Cloudflare l'enregistrement DNS que Vercel indique (en mode « DNS only », nuage gris).

## Organisation du code

| Fichier | Rôle |
| --- | --- |
| `src/app/layout.tsx` | Page HTML commune, polices, métadonnées |
| `src/app/page.tsx` | Page d'accueil : squelette prérendu, puis l'application |
| `src/app/globals.css` | Tous les styles |
| `src/components/Quintes.tsx` | Composant principal (rendu seulement dans le navigateur, via `use(browser())`) |
| `src/components/` | Cercle, clavier, partition, fiche de gamme, sélecteur, vues Notes et Progression |
| `src/lib/theorie/catalogue.ts` | Toutes les gammes : 10 gammes mères et leurs modes, puis la liste `AUTRES` |
| `src/lib/theorie/moteur.ts` | Orthographe des notes, armures, accords et fonctions, reconnaissance, modulations, suites d'accords |
| `src/lib/audio.ts` | Lecture des gammes et accords (WebAudio) |
| `src/lib/midi.ts` | Écriture du fichier MIDI |
| `src/lib/etat.ts` | État de l'application, gardé dans le navigateur |

`AGENTS.md` est créé par Next.js pour les assistants de code ; tu peux le garder.

### Ajouter une gamme

Ajoute une ligne dans `AUTRES` (`src/lib/theorie/catalogue.ts`), au format :

```
identifiant|Nom|Famille|formule|Autres noms ou remarque
```

- La formule se lit par rapport à la gamme majeure : `1 2 b3 4 5 b6 7`. `b` baisse d'un demi-ton, `#` monte d'un demi-ton, `d` baisse d'un quart de ton (`d3` = tierce neutre).
- La famille doit déjà exister dans la table `ORIGINE` du même fichier, sinon ajoute-la (elle détermine le filtre « Origine »).
- Pour qu'elle apparaisse dans la liste par défaut du sélecteur, ajoute son identifiant à `ESSENTIELLES`.
