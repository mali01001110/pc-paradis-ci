# PC Paradis — Carte mots-clés → pages

Document de référence SEO. Statut : **proposition Phase 1, en attente de validation.**
Aucune page, route ni contenu n'est créé par ce document.

- Domaine canonique : `https://www.pc-paradis.store`
- Langue / marché : français, Côte d'Ivoire (`fr`, `og:locale` = `fr_CI`)
- Devise affichée : FCFA (`priceCurrency` = `XOF`)
- Modèle : petites annonces gratuites, contact direct vendeur par téléphone / WhatsApp

---

## 1. Périmètre et règles appliquées

Trois contraintes issues de l'audit Phase 0 déterminent tout ce document.

### 1.1 Pas de livraison, pas de paiement en ligne

La plateforme ne livre pas et n'encaisse pas. Le code le dit explicitement
(`frontend/src/components/home/HowItWorks.tsx:38` — « Ni panier ni paiement en ligne :
vous traitez directement avec le vendeur. »). Il n'existe ni modèle de commande, ni
intégration de paiement, ni champ de livraison.

**Conséquence :** les mots-clés `livraison abidjan`, `livraison rapide`,
`paiement orange money`, `paiement wave`, `paiement mtn momo`, `paiement moov money`,
`paiement à la livraison` sont **écartés**, et les pages `/livraison` et `/paiement` ne
sont **pas** créées. Aucun gabarit de titre ou de meta description ne contient de promesse
de livraison ou de paiement.

Faits réellement disponibles et réutilisables dans les contenus :
annonces gratuites · sans commission · contact direct téléphone/WhatsApp ·
prix en FCFA · état du matériel (neuf / occasion / reconditionné / utilisé) ·
ville et commune du vendeur · modération et signalement des annonces.

Faits **absents du codebase**, donc indisponibles tant qu'ils ne sont pas fournis :
numéro de téléphone ou WhatsApp de la plateforme, adresse physique, profils réseaux
sociaux. Ils bloquent le NAP du pied de page et le JSON-LD `Organization` (Phase 5).

### 1.2 Catalogue gaming uniquement

4 familles / 29 sous-catégories (`apps/categories/management/commands/seed_data.py:216-258`).
Tout mot-clé sans catégorie **ni stock** est listé en §11 et ne reçoit **aucune page**
(règle dure 3 : pas de pages satellites).

### 1.3 Zéro annonce publiée aujourd'hui

`GET /api/v1/products/` renvoie `count: 0`. Les 8 annonces présentes en base sont
supprimées en douceur (`is_deleted`). Toutes les pages de catégorie, de facette et de
boutique décrites ici doivent donc naître en `noindex` et ne devenir indexables qu'au
franchissement d'un seuil d'annonces (§9).

---

## 2. Schéma d'URL

Français, minuscules, tirets, sans slash final.

| Rôle | URL | État |
|---|---|---|
| Accueil | `/` | inchangé |
| Index des catégories | `/categories` | inchangé |
| **Page catégorie** | `/categorie/{slug}` | **nouveau** |
| Catalogue + filtres | `/annonces` | depuis `/products` |
| Annonce | `/produit/{slug}` | depuis `/products/{cat}/{slug}` |
| Boutique | `/boutique/{slug}` | depuis `/shop/{slug}` |
| Index vendeurs | `/vendeurs` | depuis `/sellers` |
| Devenir vendeur | `/vendre-sur-pc-paradis` | **nouveau** |
| Pages statiques | `/a-propos` `/contact` `/faq` `/securite-achat` `/cgu` `/confidentialite` `/mentions-legales` | **nouveau** |
| Authentification | `/auth/*` | **inchangé volontairement** |
| Espaces privés | `/seller/*` `/admin/*` | inchangé |

`/auth/*` n'est pas traduit : ces pages sont en `noindex` (aucune valeur SEO) et les emails
de réinitialisation de mot de passe déjà envoyés contiennent des liens
`/auth/password-reset/{code}` qui doivent continuer à fonctionner.

**L'URL d'annonce perd le segment de catégorie.** `/produit/{slug}` et non
`/produit/{categorie}/{slug}`. Deux migrations de reparentage ont déjà été livrées
(`apps/categories/migrations/0002_reparent_tapis_de_souris.py`,
`0003_reparent_chaises_gaming.py`) : avec la catégorie dans le chemin, chaque reparentage
change silencieusement l'URL de toutes les annonces concernées. Un seul segment est stable
définitivement. Le mot-clé de catégorie est déjà présent dans la plupart des slugs, et le
fil d'Ariane porte la hiérarchie.

### 2.1 Plan de redirections 301

Au niveau edge (`vercel.json` → `redirects`), donc sans code applicatif.

| Depuis | Vers |
|---|---|
| `/products` | `/annonces` |
| `/products?<query>` | `/annonces?<query>` (query conservée) |
| `/products/:cat/:slug` | `/produit/:slug` |
| `/products/:slug` | `/produit/:slug` |
| `/shop/:slug` | `/boutique/:slug` |
| `/sellers` | `/vendeurs` |
| `/?cat=:slug` | `/categorie/:slug` |

Plus : `trailingSlash: false` avec normalisation 301. Les 308 hôte/HTTPS
(`pc-paradis.store` et `http://` → `https://www.pc-paradis.store`) fonctionnent déjà.

Ces 7 règles couvrent la totalité des URLs publiques actuellement présentes dans le
sitemap. Aucune URL existante n'est perdue.

---

## 3. Inventaire des pages — hubs

| Page | URL | Intention | Mot-clé principal | Mots-clés secondaires |
|---|---|---|---|---|
| Accueil | `/` | navigationnelle + commerciale | `marketplace informatique côte d'ivoire` | pc paradis · site de vente informatique en ligne côte d'ivoire · boutique informatique en ligne abidjan · acheter ordinateur en ligne côte d'ivoire · matériel informatique côte d'ivoire |
| Index catégories | `/categories` | commerciale | `matériel pc et gaming abidjan` | catégories matériel informatique côte d'ivoire · composants et périphériques abidjan |
| Catalogue | `/annonces` | commerciale | `annonces matériel informatique abidjan` | petites annonces informatique côte d'ivoire · matériel pc occasion abidjan · annonces pc gamer abidjan |
| Index vendeurs | `/vendeurs` | commerciale | `vendeurs matériel informatique abidjan` | boutiques pc abidjan · vendeurs pc gamer côte d'ivoire |
| Devenir vendeur | `/vendre-sur-pc-paradis` | transactionnelle | `vendre ordinateur en ligne abidjan` | vendre son pc d'occasion abidjan · revendre matériel informatique abidjan · devenir vendeur marketplace côte d'ivoire · vendre en ligne en côte d'ivoire · ouvrir une boutique en ligne côte d'ivoire |

Les requêtes de marque (`pc paradis`, `pc-paradis`, `pc paradis abidjan`,
`pc paradis côte d'ivoire`, `pc paradis store`, `pc-paradis.store`) sont servies par
l'accueil et `/a-propos`, pas par une page dédiée.

`/vendre-sur-pc-paradis` est la page à plus forte valeur du lot : l'offre dépend
entièrement du recrutement de vendeurs, la section §2.3 du brief lui est entièrement
consacrée, et elle a du contenu réellement spécifique (gratuité, zéro commission, page
boutique, suivi des vues et contacts). Aujourd'hui le lien « Vendre » du header pointe
directement sur `/auth/register` — il n'y a aucune page d'atterrissage.

---

## 4. Pages de famille (4)

| URL | Mot-clé principal | Mots-clés secondaires |
|---|---|---|
| `/categorie/composants-internes` | `composants pc abidjan` | composants informatique côte d'ivoire · pièces détachées pc abidjan · composants pc prix côte d'ivoire |
| `/categorie/composants-externes` | `périphériques pc abidjan` | périphériques gaming abidjan · périphériques informatique côte d'ivoire |
| `/categorie/accessoires` | `accessoires pc abidjan` | accessoires gaming abidjan · accessoires informatique côte d'ivoire |
| `/categorie/pc-complets` | `pc complet gamer abidjan` | pc gamer côte d'ivoire · ordinateur gamer abidjan · pc gamer prix côte d'ivoire |

Le mot-clé le plus disputé, `pc gamer abidjan`, est attribué à la **feuille**
`/categorie/uc-gamer` (c'est elle qui portera le stock), et la famille prend la variante
large. Cela évite que les deux pages se concurrencent.

---

## 5. Pages de sous-catégorie (29)

Intention transactionnelle/commerciale pour toutes. Les slugs sont ceux déjà en base — ils
ne changent pas.

### Composants internes

| URL | Mot-clé principal | Secondaires |
|---|---|---|
| `/categorie/cpu` | `processeur abidjan` | processeur intel core i5 abidjan · processeur ryzen 5 abidjan · prix processeur côte d'ivoire · processeur pc gamer abidjan |
| `/categorie/gpu` | `carte graphique abidjan` | carte graphique prix côte d'ivoire · carte graphique nvidia abidjan · carte graphique amd radeon abidjan · carte graphique gaming abidjan |
| `/categorie/carte-mere` | `carte mère abidjan` | carte mère prix côte d'ivoire · carte mère am5 abidjan · carte mère lga1700 abidjan |
| `/categorie/ram` | `barrette ram abidjan` | ram ddr4 abidjan · ram ddr5 abidjan · mémoire ram pc abidjan · prix ram abidjan |
| `/categorie/stockage` | `ssd abidjan` | ssd nvme abidjan · ssd prix côte d'ivoire · disque dur interne abidjan · ssd 1to prix abidjan |
| `/categorie/alimentation` | `alimentation pc abidjan` | bloc alimentation pc abidjan · alimentation pc prix côte d'ivoire · alimentation 80 plus gold abidjan |
| `/categorie/boitier` | `boîtier pc abidjan` | boitier pc gamer abidjan · boîtier pc prix côte d'ivoire · boitier atx abidjan |
| `/categorie/ventilateurs` | `ventilateur pc abidjan` | ventilateur boîtier rgb abidjan · ventilateur 120mm abidjan |
| `/categorie/watercooling` | `watercooling abidjan` | refroidissement liquide pc abidjan · watercooling aio abidjan |
| `/categorie/refroidissement-a-air` | `ventirad abidjan` | refroidissement cpu abidjan · ventirad prix côte d'ivoire · refroidisseur processeur abidjan |

### Composants externes

| URL | Mot-clé principal | Secondaires |
|---|---|---|
| `/categorie/ecrans` | `écran pc abidjan` | écran gamer 144hz abidjan · moniteur abidjan · écran 27 pouces prix abidjan · écran pc prix côte d'ivoire |
| `/categorie/claviers` | `clavier gamer abidjan` | clavier mécanique abidjan · clavier abidjan · clavier gaming prix côte d'ivoire |
| `/categorie/souris` | `souris gamer abidjan` | souris sans fil abidjan · souris abidjan · souris gaming prix abidjan |
| `/categorie/casques` | `casque gamer abidjan` | casque bluetooth abidjan · casque pc abidjan · casque gaming prix côte d'ivoire |
| `/categorie/manettes` | `manette abidjan` | manette pc abidjan · manette ps5 abidjan · manette xbox abidjan |
| `/categorie/volants` | `volant gaming abidjan` | volant de course pc abidjan · volant simulation abidjan |
| `/categorie/joysticks` | `joystick abidjan` | joystick pc abidjan · manche de vol abidjan |
| `/categorie/microphones` | `micro streaming abidjan` | microphone pc abidjan · micro usb streaming abidjan |
| `/categorie/webcams` | `webcam abidjan` | webcam pc abidjan · webcam full hd abidjan |

### Accessoires

| URL | Mot-clé principal | Secondaires |
|---|---|---|
| `/categorie/cables` | `câble hdmi abidjan` | câble pc abidjan · câble displayport abidjan · câble alimentation pc abidjan |
| `/categorie/cables-rgb` | `câble rgb abidjan` | câble extension rgb pc abidjan · gaine câble pc abidjan |
| `/categorie/adaptateurs` | `adaptateur usb-c abidjan` | adaptateur hdmi abidjan · hub usb abidjan · adaptateur pc abidjan |
| `/categorie/accessoires-pc` | `accessoires pc abidjan` | pâte thermique abidjan · support pc abidjan |
| `/categorie/tables-gaming` | `bureau gamer abidjan` | table gaming abidjan · bureau gaming prix abidjan |
| `/categorie/chaises-gaming` | `chaise gamer abidjan` | chaise gaming prix côte d'ivoire · fauteuil gamer abidjan |
| `/categorie/tapis-de-souris` | `tapis de souris abidjan` | tapis de souris gamer xxl abidjan · tapis souris rgb abidjan |

Note : `accessoires-pc` et la famille `/categorie/accessoires` visent la même expression
`accessoires pc abidjan`. À la rédaction (Phase 3), la famille prendra l'angle large
(« tous les accessoires ») et la feuille l'angle produit (petit matériel : pâte thermique,
supports, visserie). Si la concurrence des deux pages se confirme en Search Console,
`/categorie/accessoires-pc` basculera en `noindex` avec canonical vers la famille.

### PC complets

| URL | Mot-clé principal | Secondaires |
|---|---|---|
| `/categorie/uc-gamer` | `pc gamer abidjan` | unité centrale gamer abidjan · config pc gamer abidjan · pc gamer pas cher abidjan · pc gamer prix côte d'ivoire · pc gamer sur mesure abidjan |
| `/categorie/laptop-gamer` | `ordinateur portable gamer abidjan` | pc portable gamer abidjan · laptop gamer côte d'ivoire · asus rog abidjan · acer nitro abidjan |
| `/categorie/console-portable` | `console portable abidjan` | steam deck abidjan · rog ally abidjan · nintendo switch abidjan |

**`ordinateur portable abidjan` (et ses variantes génériques) n'est volontairement pas
attribué.** Le catalogue ne contient que des portables gaming ; viser la requête générique
enverrait sur une page qui ne répond pas à l'intention. La requête est listée en §11.

Les mots-clés de marque × portable du brief se répartissent ainsi : `asus rog abidjan` et
`acer nitro abidjan` sont dans le périmètre (ce sont des gammes gaming) ; `hp elitebook`,
`hp probook`, `dell latitude`, `dell inspiron`, `lenovo thinkpad`, `lenovo ideapad`,
`asus vivobook`, `acer aspire`, `macbook` ne le sont pas.

---

## 6. Facettes indexables

Les facettes existent déjà côté API : `?brand_slug=`, `?condition=`, `?city=`, `?commune=`,
`?min_price=`, `?max_price=`, `?posted_within=`, `?has_images=`, `?attr_<clé>=`,
`?ordering=`, `?page=` (`apps/products/views.py:31-77`). Combinatoire infinie — d'où une
liste blanche courte, adossée aux mots-clés ci-dessus et aux **valeurs réellement présentes
dans `seed_data.py`**.

### Liste blanche proposée

| Facette | Valeurs | Mot-clé visé |
|---|---|---|
| `cpu` × `attr_series` | `Core i5`, `Core i7`, `Ryzen 5`, `Ryzen 7` | processeur intel core i5 abidjan · processeur ryzen 5 abidjan … |
| `ram` × `attr_ram_type` | `DDR4`, `DDR5` | ram ddr4 abidjan · ram ddr5 abidjan |
| `stockage` × `attr_storage_type` | `SSD NVMe` | ssd nvme abidjan |
| `gpu` × `attr_manufacturer` | `NVIDIA`, `AMD` | carte graphique nvidia abidjan · carte graphique amd radeon abidjan |
| `ecrans` × `attr_refresh_rate` | `144` | écran gamer 144hz abidjan |
| `souris` et `casques` × `attr_connection` | `Sans fil` | souris sans fil abidjan · casque bluetooth abidjan |
| `uc-gamer` et `laptop-gamer` × `condition` | `OCCASION` | pc gamer occasion abidjan · pc portable gamer occasion abidjan |

Soit **~14 pages de facette au maximum**, toutes adossées à un mot-clé explicite du brief.
Tout le reste : `noindex, follow` + canonical vers la catégorie parente.

### Règles

1. Une facette n'est indexable que si elle porte **au moins 3 annonces actives**. En
   dessous : `noindex, follow`. Aujourd'hui, à 0 annonce, **aucune** facette n'est
   indexable.
2. `?ordering=`, `?page=1`, `?view=`, `?utm_*` → canonical vers l'URL propre.
   `?page=2` et suivantes restent indexables avec canonical auto-référent.
3. `/annonces?q=` (recherche interne) → `noindex` systématique.
4. Aucun lien `<a href>` crawlable ne doit pointer vers une combinaison hors liste
   blanche ; le panneau de filtres génère ses URLs côté client.
5. La forme d'URL exacte de ces facettes (query string ou chemin propre) est une décision
   de Phase 2. Les valeurs contenant des espaces (`Core i5`, `SSD NVMe`, `Sans fil`)
   demandent soit un encodage, soit une table de correspondance slug → valeur.

### Ce que les facettes ne peuvent pas servir

Les requêtes au niveau **modèle** — `rtx 3060 prix abidjan`, `rtx 4060 prix abidjan`,
`rtx 4070 abidjan`, `rtx 5060 abidjan`, `rtx 5070 abidjan`, `ssd 1to prix abidjan`,
`écran 27 pouces prix abidjan` — n'ont pas de facette correspondante : l'attribut `series`
de `gpu` s'arrête à la génération (`RTX 40`, `RTX 50`), pas au modèle.

Ces requêtes sont servies par les **pages d'annonce**, dont le slug contient le modèle
(`/produit/msi-geforce-rtx-3060-ventus-2x-12g-oc`). C'est le mode de référencement normal
d'un site d'annonces, et c'est pourquoi la qualité des titres d'annonce (Phase 3) compte
plus que n'importe quelle page de facette. Aucune page générée ne doit viser ces requêtes.

---

## 7. Marques — reporté

Le filtrage par marque existe (`?brand_slug=`, `apps/products/views.py`), donc des pages
`/marque/{slug}` sont techniquement possibles. Elles sont néanmoins **reportées**, pour
trois raisons :

1. **La table des marques mélange fabricants et gammes** (~400 lignes) : `ASUS` et
   `ASUS ROG`, `Corsair` et `Corsair Vengeance`, `Samsung` et `Samsung 980 PRO` (une
   référence unique), `Kingston` et `Kingston Fury`, `WD Black` sans `WD`
   (`seed_data.py:15-196`). Des pages de marque sur cette base se fragmenteraient et se
   dupliqueraient.
2. **`POST /api/v1/brands/` est ouvert sans authentification**
   (`apps/categories/views.py:150-156`) : n'importe qui peut créer une marque. Il faut
   fermer cette faille avant d'exposer la taxonomie en URLs.
3. **Les mots-clés de marque du brief visent des portables bureautiques** (HP EliteBook,
   Dell Latitude, ThinkPad, MacBook) qui sont hors catalogue. Les marques réellement
   présentes (NVIDIA, AMD, ASUS, MSI, Logitech, Corsair…) n'ont pas de requête associée
   dans la liste fournie.

Prérequis avant d'ouvrir des pages de marque : nettoyage de la taxonomie (fusion des
gammes dans leur fabricant), fermeture du POST, et au moins 3 annonces par marque.

---

## 8. Gabarits produit, boutique et pages statiques

| Page | URL | Intention | Mot-clé principal | Secondaires |
|---|---|---|---|---|
| Annonce | `/produit/{slug}` | transactionnelle | titre de l'annonce (dynamique) | `{marque}` · `{catégorie}` · `{état}` · `{ville}` · prix en fcfa |
| Boutique | `/boutique/{slug}` | navigationnelle | `{nom de la boutique}` | matériel pc {ville} · vendeur pc gamer {ville} · annonces {nom de la boutique} |
| À propos | `/a-propos` | navigationnelle | `pc paradis` | pc paradis abidjan · pc paradis côte d'ivoire · pc-paradis.store |
| Contact | `/contact` | navigationnelle | `contact pc paradis` | — |
| FAQ | `/faq` | informationnelle | `comment acheter du matériel pc en ligne en côte d'ivoire` | questions fréquentes pc paradis · comment contacter un vendeur pc abidjan |
| Sécurité d'achat | `/securite-achat` | informationnelle | `comment éviter les arnaques en achetant un pc en ligne` | comment vérifier un pc d'occasion avant achat · acheter un pc d'occasion en toute sécurité abidjan |
| CGU | `/cgu` | confiance / légal | aucun | — |
| Confidentialité | `/confidentialite` | confiance / légal | aucun | — |
| Mentions légales | `/mentions-legales` | confiance / légal | aucun | — |

Aucun mot-clé n'est attribué aux pages légales : ce sont des signaux de confiance, pas des
pages d'acquisition.

`/securite-achat` est la seule page informationnelle proposée hors blog. Elle est adossée à
des fonctionnalités réelles (modération des annonces, signalement en 7 motifs,
`apps/reports/models.py:10-19`) et couvre deux requêtes de la section §2.15 du brief sans
rien inventer.

`/cgu` répond aussi à un manque fonctionnel : le modèle `Seller` possède un champ
`terms_accepted` et le formulaire d'inscription le demande, mais **aucune page de
conditions n'existe** pour que l'utilisateur les lise.

---

## 9. Matrice d'indexation

| Page / surface | Indexable | Canonical |
|---|---|---|
| `/` | oui | auto-référent |
| `/categories` | oui | auto-référent |
| `/categorie/{slug}` avec ≥ 1 annonce | oui | auto-référent |
| `/categorie/{slug}` vide | **non** (`noindex, follow`) | parent |
| Facette en liste blanche, ≥ 3 annonces | oui | auto-référent |
| Toute autre combinaison de filtres | **non** (`noindex, follow`) | catégorie parente |
| `/annonces` sans paramètre | oui | auto-référent |
| `/annonces?q=…` | **non** | `/annonces` |
| `?page=2` et suivantes | oui | auto-référent (pas vers la page 1) |
| `/produit/{slug}` active | oui | auto-référent |
| `/produit/{slug}` vendue | oui, 200, `availability: SoldOut` | auto-référent |
| `/produit/{slug}` supprimée | 301 vers la catégorie, ou 410 | — |
| `/boutique/{slug}` avec ≥ 1 annonce | oui | auto-référent |
| `/boutique/{slug}` sans annonce | **non** | `/vendeurs` |
| `/vendeurs`, `/vendre-sur-pc-paradis` | oui | auto-référent |
| Pages statiques | oui | auto-référent |
| `/auth/*` | **non** | — |
| `/seller/*`, `/admin/*` | **non** + `Disallow` robots.txt | — |
| Slug inconnu | **404 réel** | — |

Chaque annonce est **auto-canonique**. Il n'y a pas d'entité produit partagée ni de couche
d'offres dans le modèle de données (`apps/products/models.py:39-110` — `seller`, `price`,
`condition`, `city`, `phone` vivent sur l'annonce), donc la stratégie « une page produit,
plusieurs offres » est impossible sans une nouvelle couche de modèle. Deux annonces du même
matériel par deux vendeurs différents sont du contenu légitimement distinct : vendeur, prix,
état et localisation diffèrent. Le risque réel est le doublon par **un même vendeur**
(déjà visible : `nvidia-rtx-4060-ti-16gb` / `nvidia-rtx-4060-ti-16gb-2`) — traité en
Phase 3 par une détection de doublons dans la file de modération, pas par canonical.

---

## 10. Gabarits de titre et de meta description

Sans aucune mention de livraison ni de paiement (§1.1). Titres ≤ 60 caractères, meta
descriptions ≤ 155, troncature propre.

| Page | Titre | Meta description |
|---|---|---|
| Accueil | `PC Paradis — Marketplace informatique en Côte d'Ivoire` | Achetez et vendez du matériel PC, gaming et informatique en Côte d'Ivoire. Annonces gratuites, sans commission, contact direct avec le vendeur. |
| Famille / catégorie | `{Catégorie} à Abidjan — Prix en FCFA \| PC Paradis` | `{N}` annonces de `{catégorie}` en Côte d'Ivoire, neuf et occasion, à partir de `{prix min}` FCFA. Contactez le vendeur par téléphone ou WhatsApp. |
| Facette | `{Catégorie} {Valeur} à Abidjan \| PC Paradis` | `{N}` annonces de `{catégorie}` `{valeur}` en Côte d'Ivoire à partir de `{prix min}` FCFA. |
| Annonce | `{Titre} — {prix} FCFA \| PC Paradis` | `{Titre}` (`{état}`) à `{prix}` FCFA, proposé par `{boutique}` à `{ville}`. `{specs clés}`. Contact direct téléphone ou WhatsApp. |
| Boutique | `{Boutique} — Boutique sur PC Paradis` | `{description de la boutique}` ou, à défaut : `{N}` annonces de matériel PC et gaming à `{ville}`. |
| `/vendeurs` | `Vendeurs de matériel PC à Abidjan \| PC Paradis` | Découvrez les boutiques de matériel PC et gaming en Côte d'Ivoire et contactez les vendeurs directement. |
| `/vendre-sur-pc-paradis` | `Vendre son matériel PC à Abidjan — PC Paradis` | Publiez vos annonces de matériel PC et gaming gratuitement, sans commission. Vous gardez 100 % du prix de vente et traitez directement avec l'acheteur. |
| Statiques / FAQ | rédigé à la main | rédigé à la main |

Une catégorie vide n'étant pas indexée, elle n'a pas de gabarit.

Tous les champs `{}` proviennent de colonnes réelles. `{prix min}` est omis si la catégorie
n'a aucune annonce ; `{N}` n'est jamais arrondi ni inventé ; `{specs clés}` vient de
`ProductAttributeValue`. Aucun avis, note ou délai n'apparaît nulle part — il n'existe
aucun modèle de notation dans le backend.

Sur toutes les pages : `<html lang="fr">`, `og:locale` = `fr_CI`,
`og:site_name` = `PC Paradis`, `og:type` (`website` ou `product`),
`og:image` (photo principale de l'annonce, sinon image de marque 1200×630),
`twitter:card` = `summary_large_image`.

---

## 11. Lacunes — mots-clés sans page

### 11.1 Hors catalogue : aucune page créée

Ces familles n'ont ni catégorie, ni attribut, ni stock. Créer des pages pour elles
produirait des pages satellites vides (règle dure 3). Elles ne deviennent des candidates
que si le catalogue est étendu **et** que des vendeurs y publient.

| Famille de requêtes | Exemples | Ce qu'il faudrait |
|---|---|---|
| Portables généralistes | ordinateur portable abidjan · prix ordinateur portable côte d'ivoire · pc portable pas cher abidjan · ordinateur portable étudiant abidjan · ordinateur portable core i5 prix abidjan | catégorie `ordinateurs-portables` + attributs + stock |
| Marques de portables | hp elitebook · hp probook · dell latitude · dell inspiron · lenovo thinkpad · asus vivobook · acer aspire · macbook air / pro | idem + nettoyage de la taxonomie des marques (§7) |
| Bureau non-gamer | pc de bureau abidjan · unité centrale prix côte d'ivoire · pc tout-en-un abidjan · imac abidjan · mini pc abidjan · station de travail abidjan | catégories dédiées |
| Impression et bureautique | imprimante abidjan · imprimante multifonction abidjan · imprimante laser abidjan · cartouche d'encre abidjan · toner abidjan · scanner abidjan · photocopieuse abidjan | nouvelle famille complète |
| **Protection électrique** | onduleur abidjan · onduleur pour pc abidjan · régulateur de tension abidjan · stabilisateur de tension abidjan · multiprise parafoudre abidjan · batterie onduleur abidjan | nouvelle famille — **forte pertinence locale (coupures de courant)** |
| Réseau | routeur wifi abidjan · routeur 4g abidjan · répéteur wifi abidjan · switch réseau abidjan · câble rj45 abidjan · clé wifi usb abidjan | nouvelle famille |
| Stockage externe et mobilité | disque dur externe abidjan · ssd externe abidjan · clé usb abidjan · carte mémoire abidjan · chargeur pc portable abidjan · batterie pc portable abidjan · sacoche ordinateur abidjan · refroidisseur pc portable abidjan | sous-catégories dédiées (distinctes de `stockage`, qui est interne) |
| Tablettes | tablette abidjan · ipad abidjan prix | nouvelle catégorie |
| Consoles de salon | ps5 abidjan prix · xbox abidjan | nouvelle catégorie (`console-portable` ne couvre que le portable) |
| Logiciels | licence windows 11 abidjan · microsoft office côte d'ivoire · antivirus abidjan | nouvelle catégorie + modèle de produit dématérialisé |
| Services | réparation ordinateur abidjan · maintenance informatique abidjan · installation réseau abidjan | changement de modèle : la plateforme ne vend pas de services |

Parmi ces manques, les deux à plus fort retour local sont la **protection électrique**
(§2.9 du brief — demande réelle liée aux coupures) et les **portables généralistes**
(volume de recherche le plus élevé de toute la liste). Ce sont les deux premières extensions
de catalogue à envisager, mais c'est une décision produit, pas SEO.

### 11.2 Écartés définitivement

| Requêtes | Raison |
|---|---|
| livraison abidjan · livraison rapide · paiement orange money · paiement wave · paiement mtn momo · paiement moov money · paiement à la livraison | La plateforme ne livre pas et n'encaisse pas (§1.1). Les cibler serait une promesse fausse. |
| Communes et villes en pages dédiées (Cocody, Plateau, Yopougon, Bouaké, San-Pédro…) | Pas de contenu local distinct : ni stock par commune, ni point de retrait, ni conditions locales. Les villes et communes apparaissent naturellement sur les annonces (champs `city` / `commune`, saisis par le vendeur) et dans les facettes, jamais en pages satellites. |
| Guides d'achat §2.15 portant sur des produits hors catalogue (portables, imprimantes, onduleurs, routeurs) | Hors périmètre choisi. À reconsidérer avec le blog (Phase 6), et seulement pour les sujets couverts par le catalogue. |

### 11.3 Couverture par section du brief

| Section | Couverture |
|---|---|
| 2.1 Marque | complète (accueil + `/a-propos`) |
| 2.2 Marketplace / magasin | complète (accueil, `/categories`, `/annonces`) |
| 2.3 Côté vente | complète (`/vendre-sur-pc-paradis`) |
| 2.4 Portables | **partielle** — gaming uniquement (`laptop-gamer`) |
| 2.5 Bureau et gaming | **partielle** — gamer oui (`uc-gamer`), bureau et station non |
| 2.6 Composants | complète (10 feuilles + facettes) |
| 2.7 Périphériques | complète (9 feuilles + chaises, tapis, hub) |
| 2.8 Impression | **nulle** |
| 2.9 Protection électrique | **nulle** |
| 2.10 Réseau | **nulle** |
| 2.11 Stockage externe et accessoires | **partielle** — câbles, adaptateurs, hub oui ; externe et mobilité non |
| 2.12 Catégories optionnelles | **partielle** — manettes et consoles portables oui ; tablettes, consoles de salon, logiciels, services non |
| 2.13 Modificateurs transactionnels | partielle — prix, pas cher, neuf, occasion, reconditionné, fcfa oui ; livraison et paiement écartés |
| 2.14 Modificateurs locaux | pas de page dédiée, par choix (§11.2) |
| 2.15 Informationnel | 2 requêtes couvertes par `/securite-achat` ; le reste dépend du blog (Phase 6) |

---

## 12. Récapitulatif

- **Pages à créer :** 4 familles + 29 sous-catégories = 33 pages de catégorie (aucune
  n'existe aujourd'hui, les catégories ne sont que des paramètres `?cat=`), 1 page
  « devenir vendeur », 7 pages statiques. Soit **41 nouvelles pages**, plus ~14 facettes
  conditionnées au stock.
- **Pages existantes à migrer :** accueil, `/categories`, `/annonces`, `/produit/*`,
  `/boutique/*`, `/vendeurs` — 7 règles de redirection 301 couvrent tout.
- **Gabarits à définir :** annonce, boutique, catégorie, facette (§10).
- **Bloqué sur une décision produit :** extension du catalogue (§11.1).
- **Bloqué sur des données manquantes :** téléphone/WhatsApp de la plateforme et profils
  réseaux sociaux, requis pour le NAP et le JSON-LD `Organization` (Phase 5).
- **Rappel :** à 0 annonce publiée, l'intégralité de ces pages naît en `noindex`. La
  mécanique sera correcte ; le classement dépend du remplissage du catalogue par les
  vendeurs.
