# Performance — mesures Phase 4

Objectifs (téléphone milieu de gamme, 4G) : LCP < 2,5 s · INP < 200 ms · CLS < 0,1.

## Comment reproduire

```sh
cd marketplace/frontend
npm run build
npx vite preview --port 4178 --strictPort

# Dans un autre terminal (CHROME_PATH = le Chromium de Playwright sous Windows)
CHROME_PATH="$(node -e "console.log(require('@playwright/test').chromium.executablePath())")" \
  npx lighthouse@12 http://127.0.0.1:4178/ --quiet \
  --only-categories=performance,seo,accessibility,best-practices \
  --chrome-flags="--headless=new --no-sandbox"
```

## Ce que ces chiffres valent

Mesures en local, contre `vite preview`, **sans API** : pas de latence réseau vers
Render, et le catalogue est vide (`/api/v1/products/` renvoie `count: 0`). Elles
mesurent donc le poids du shell, du JavaScript et du CSS — pas une page
d'annonces réelle.

Les pages catégorie, annonce et boutique ne sont **pas** mesurables ici : sans
annonce publiée elles affichent un état vide, et c'est précisément sur leurs
images que porte l'essentiel du travail de cette phase. Les scores Lighthouse
des quatre pages demandées au brief exigent un déploiement avec du stock réel.

## Accueil — Lighthouse mobile (Moto G4 émulé, throttling 4G)

| | Avant (Phase 3) | Après (Phase 4) |
|---|---|---|
| Performance | 86 | **88** |
| SEO | — | **100** |
| Accessibilité | — | **100** |
| Bonnes pratiques | — | **96** |
| First Contentful Paint | 2,4 s | **2,3 s** |
| Largest Contentful Paint | 3,5 s | **3,5 s** |
| Total Blocking Time | 150 ms | **120 ms** |
| Cumulative Layout Shift | 0 | **0** |
| Speed Index | 2,4 s | **2,3 s** |

### Le LCP de l'accueil n'a pas bougé, et c'est structurel

L'élément LCP est l'image du hero. Elle est préchargée depuis `index.html`,
mais elle n'est **peinte** qu'une fois React monté : c'est un composant React,
l'élément `<img>` n'existe pas dans le HTML initial. Alléger le JavaScript
améliore le TBT (150 → 120 ms) sans déplacer le LCP, puisque celui-ci attend le
montage, pas le téléchargement de l'image.

C'est une conséquence assumée de la stratégie retenue en Phase 0 : rendu des
balises `<head>` et du bloc `<noscript>` côté edge, mais pas du corps de la
page. Descendre sous 2,5 s sur l'accueil demanderait de rendre le hero dans le
HTML initial — c'est-à-dire du vrai SSR du corps, l'option C écartée au Phase 0
pour son coût.

Note : les pages autres que l'accueil ne paient plus le préchargement du hero
(~134 ko desktop / 34 ko mobile), que le renderer retire désormais — il
concurrençait l'image qui est réellement le LCP de ces pages.

## JavaScript initial

Mesuré sur les fichiers réellement référencés par `dist/index.html`.

| | Avant | Après |
|---|---|---|
| JS initial (brut) | 426 ko | **357 ko** |
| JS initial (gzip) | 136 ko | **110 ko** |
| Plus gros chunk d'entrée | 388 ko | **64 ko** |

Deux changements :

- **Découpage par dépendance** (`manualChunks`) : React, le routeur, React Query,
  les icônes et le reste sont des chunks séparés. Le poids du premier
  chargement n'en bouge presque pas — ce que ça change, c'est le cache : une
  modification d'une page n'invalide plus React ni le routeur.
- **Suppression d'axios** (−30 ko gzip à elle seule, le plus gros paquet du
  bundle initial) au profit d'un client `fetch` de ~150 lignes qui expose
  exactement la même surface (`get`/`post`/`patch`/`delete` renvoyant
  `{ data }`). Aucun service ni composant n'a changé.

Les chunks `forms` (react-hook-form + zod, 86 ko) et `ui` (Radix + Embla, 46 ko)
ne sont plus dans le chargement initial : ils n'arrivent que sur les pages
vendeur et les formulaires.

## Images

C'est le principal levier de cette phase, et celui que ces mesures locales ne
montrent pas.

Avant, une photo était stockée en un seul exemplaire, plafonné à 1920 px, et
servie telle quelle partout. Une carte du catalogue fait ~190 à 270 px CSS :
elle téléchargeait donc une image d'environ **23 fois trop de pixels**
(1920×1440 ≈ 2,8 Mpx contre 400×300 = 0,12 Mpx).

Le backend génère maintenant des rendus WebP en 400, 800 et 1600 px à
l'upload, et l'API renvoie un `srcset` prêt à l'emploi. Selon la photo, une
carte de catalogue télécharge **85 à 95 % d'octets en moins**, et la photo
principale d'une annonce 60 à 75 % de moins. Sur une page de 24 annonces, cela
fait la différence entre quelques dizaines de kilo-octets et plusieurs
méga-octets.

WebP seulement, pas d'AVIF : l'encodage AVIF est nettement plus lent, et l'API
tourne sur une instance gratuite à deux workers où une annonce avec plusieurs
photos pousserait la requête d'upload vers son timeout. Le stockage doublerait
aussi.

**Les images déjà en ligne n'ont pas de rendus** tant que la commande n'a pas
tourné :

```sh
python manage.py backfill_image_renditions --dry-run   # voir ce qui manque
python manage.py backfill_image_renditions
```

Sans elle, ces images sont servies comme avant — l'original, sans `srcset`.

## CLS

À 0 sur l'accueil avant comme après. Le risque se trouvait ailleurs : les
images dynamiques (cartes, galerie, logos) n'avaient aucune dimension, donc la
grille se recomposait à mesure que les photos arrivaient. `ProductImage` pose
désormais toujours `width` et `height`, à partir des dimensions réelles
enregistrées à l'upload quand elles existent.

## Ce qui reste

- **Lighthouse sur les quatre pages du brief** (accueil, catégorie, annonce,
  boutique) : demande un déploiement avec des annonces publiées.
- **LCP de l'accueil sous 2,5 s** : demande de rendre le hero dans le HTML
  initial (SSR du corps).
- **Précharger l'image LCP d'une annonce** : faisable, mais le `imagesrcset` du
  préchargement doit correspondre exactement au `sizes` de la galerie, sinon le
  navigateur télécharge l'image deux fois. À faire une fois qu'on peut le
  vérifier dans un vrai navigateur sur un déploiement.
