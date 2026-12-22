# Quintes

Application d'aide à la composition : cycle des quintes, 119 gammes (modes, gammes juives, maqâms arabes avec quarts de ton, ragas, pentatoniques, Messiaen, bebop…), partition avec armure ♯/♭, accords de la gamme, recherche d'une gamme à partir de notes, grille de progression avec modulations, export MIDI.

**Atelier d'harmonie** (onglets Modulations, Palette, Au clavier) :

- **Modulations** : d'une tonalité à n'importe quelle autre, tous les chemins (accord pivot, septième diminuée réinterprétée, sixte allemande, note commune, dominante directe, coupure franche), chacun joué, chiffré dans les deux tonalités et expliqué, avec la conduite des voix à quatre parties (sans quintes ni octaves parallèles).
- **Palette** : les couleurs hors de la gamme d'une tonalité (emprunts modaux, napolitaine, sixte allemande, septième diminuée, dominante de la dominante, médiantes chromatiques, transformations P, L, R), chacune dans une petite phrase qu'on écoute.
- **Au clavier** : branche un clavier MIDI (Chrome ou Edge) ; l'accord joué est nommé et chiffré, la tonalité est devinée, l'historique s'affiche, et trois pistes sont proposées (résoudre, surprendre, moduler), à afficher, à révéler après ton essai, ou à masquer. La souris marche aussi.
- **Carnet** : tout ce que tu gardes (chemins, phrases, passages joués), avec écoute et export MIDI.

**École** (onglet École) : séances de dix questions, générées à l'infini, avec un niveau qui monte ou redescend selon tes réponses et les points faibles qui reviennent plus souvent.

- **Oreille** : cadences (jusqu'à la napolitaine, la sixte allemande et la tierce picarde), degrés d'une progression (réponse possible au clavier MIDI), couleurs hors de la gamme, procédé et destination d'une modulation.
- **Orchestration** : tessitures et registres de 19 instruments et voix (en sons réels, puis en notes écrites), l'instrument qui ne peut pas jouer une note, transpositions (si♭, fa, octave), et conducteurs où une faute s'est glissée (tessiture, transposition, grave trop serré, mélodie couverte).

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
| `src/lib/theorie/harmonie.ts` | Atelier d'harmonie : accords épelés, chiffrage (dominantes secondaires, napolitaine, sixtes), chemins de modulation, conduite des voix SATB, palette, reconnaissance d'accord et de tonalité |
| `src/components/atelier/` | Vues Modulations, Palette, Au clavier, et le carnet |
| `src/lib/ecole/` | Générateurs d'exercices (oreille, orchestration avec les tessitures des instruments) et suivi des progrès |
| `src/components/ecole/` | Vue École et portée des exercices (clés de sol, fa, ut) |
| `src/lib/clavierMidi.ts` | Lecture du clavier MIDI (Web MIDI), pédale de sustain comprise |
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
