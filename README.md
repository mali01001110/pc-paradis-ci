# PC Paradis — Marketplace PC Hardware & Gaming

Marketplace spécialisée PC Hardware et Gaming pour la Côte d'Ivoire. Les vendeurs
publient gratuitement leurs annonces (sans commission) ; les acheteurs les
contactent directement par téléphone ou WhatsApp.

Le code de l'application se trouve dans [`marketplace/`](marketplace/).

## Stack technique

| Composant | Technologie |
|-----------|-------------|
| Frontend  | React 18 + TypeScript + Vite + Tailwind CSS (Radix UI / shadcn/ui) |
| Backend   | Django 5.2 + Django REST Framework + SimpleJWT |
| Base de données | PostgreSQL 16 (recherche plein texte FTS) |
| Cache | Redis 7 en local (Docker) ; table PostgreSQL `django_cache` en production gratuite (Redis optionnel via `REDIS_URL`) |
| Tâches asynchrones | Celery (configuré, aucune tâche définie ; non déployé) |
| API | REST v1 versionnée (`/api/v1/`), OpenAPI/Swagger via drf-spectacular |
| Hébergement | Vercel (frontend), Render (API), Supabase (PostgreSQL), Cloudflare R2 (images) |
| CI/CD | GitHub Actions |

## Prérequis

- Docker & Docker Compose
- Python 3.14+ (backend natif si sans Docker)
- Node.js 22+ (frontend natif si sans Docker)

## Démarrage rapide

### Avec Docker (recommandé)

```bash
cd marketplace

# 1. Configurer
cp .env.example .env

# 2. Lancer tous les services (migrations + seed du catalogue au démarrage)
docker compose up --build

# 3. Créer un superuser admin
docker compose exec backend python manage.py createsuperuser
```

Les services seront disponibles sur :
- **Frontend** : http://localhost:5173
- **Backend API** : http://localhost:8000
- **Swagger** : http://localhost:8000/api/docs/
- **API Health** : http://localhost:8000/api/health/

### Sans Docker (développement local)

```bash
# Backend
cd marketplace/backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt -r requirements-dev.txt
cp ../.env.example .env
python manage.py migrate
python manage.py seed_catalogue
python manage.py runserver

# Frontend (autre terminal)
cd marketplace/frontend
npm install
npm run dev
```

En natif, le frontend tourne sur http://localhost:5182 et Vite redirige `/api`
et `/media` vers le backend sur le port 8000.

### Variables d'environnement frontend

| Variable | Rôle |
|----------|------|
| `VITE_API_URL` | Origine de l'API (ex. `https://pc-paradis-api.onrender.com`, sans `/api/v1`) |
| `VITE_GOOGLE_CLIENT_ID` | ID client OAuth Google (public — jamais le secret) |

## Structure du projet

```
.
├── .github/workflows/ci-cd.yml   # Pipeline CI/CD
├── render.yaml                   # Blueprint Render (API)
├── docs/adr/                     # Décisions d'architecture
└── marketplace/
    ├── backend/
    │   ├── config/               # Settings Django (base/development/production/test)
    │   ├── apps/
    │   │   ├── accounts/         # Auth, JWT, MFA, Google, profil, modération vendeurs
    │   │   ├── shops/            # Boutiques vendeurs
    │   │   ├── categories/       # Catégories, marques, caractéristiques dynamiques
    │   │   ├── products/         # Annonces, recherche FTS, filtres, modération
    │   │   ├── images/           # Traitement des images produits
    │   │   ├── contacts/         # Suivi des clics Appel/WhatsApp
    │   │   ├── analytics/        # Statistiques vendeur et plateforme
    │   │   └── reports/          # Signalements
    │   ├── Dockerfile
    │   └── manage.py
    ├── frontend/
    │   ├── src/
    │   │   ├── pages/            # Pages (public, vendeur, admin, auth)
    │   │   ├── components/       # Composants réutilisables
    │   │   ├── layouts/          # Mise en page
    │   │   ├── services/         # Client API (axios)
    │   │   ├── hooks/            # Hooks React (useAuth, …)
    │   │   ├── i18n/             # Traductions
    │   │   └── types/            # Types TypeScript
    │   ├── tests/e2e/            # Scénarios Playwright
    │   └── vercel.json           # Build + réécritures SPA
    ├── docs/DEPLOYMENT.md        # Guide de déploiement
    ├── infrastructure/
    ├── docker-compose.yml        # Développement
    ├── docker-compose.prod.yml   # Production auto-hébergée (nginx TLS, backups)
    └── .env.example
```

## Pages principales

| Route | Page |
|-------|------|
| `/` | Accueil : recherche, catégories |
| `/products` | Catalogue filtrable (`?q=`, `?cat=`, `?brands=`, `?condition=`, `?min_price=`, `?max_price=`, `?city=`, `?commune=`, `?posted_within=`, `?has_images=`, `?attr_<clé>=`, `?ordering=`, `?page=`) |
| `/products/:categorySlug/:productSlug` | Fiche produit |
| `/categories` | Toutes les catégories |
| `/sellers` · `/shop/:slug` | Boutiques vendeurs |
| `/auth/login` · `/auth/register` | Connexion / inscription |
| `/seller/*` | Tableau de bord vendeur (boutique, annonces, contacts, analytics, sécurité) |
| `/admin/*` | Administration (modération, vendeurs, signalements, analytics) |

La barre de recherche de l'accueil redirige vers `/products?q=…` (en conservant
la catégorie sélectionnée).

## Catalogue

Quatre familles et 29 sous-catégories :

| Famille | Sous-catégories |
|---------|-----------------|
| Composants Internes | Processeurs, Cartes graphiques, Carte mère, RAM, Stockage, Alimentation, Boîtier, Ventilateurs, Watercooling, Refroidissement CPU |
| Composants Externes | Écrans gaming, Claviers gaming, Souris gaming, Casques gaming, Manettes, Volants, Joysticks, Microphones, Webcams |
| Accessoires | Câbles, Câbles RGB, Adaptateurs, Accessoires PC, Tables gaming, Chaises gaming, Tapis de souris |
| PC Complets | UC Gamer, Laptop Gamer, Console Portable |

Chaque sous-catégorie a ses propres caractéristiques (`AttributeDefinition` :
texte, nombre, oui/non, choix ou choix multiples). Elles construisent le
formulaire du vendeur (les champs `required` sont obligatoires) et, quand elles
sont `filterable`, les filtres du catalogue (`attr_<clé>`). Par exemple, un
UC Gamer exige processeur, carte graphique, RAM et stockage, et se filtre par
gamme de processeur, série de carte graphique, refroidissement ou
périphériques inclus.

Les marques sont communes à toutes les catégories : le formulaire vendeur les
propose toutes. « Clone » désigne un PC assemblé sans marque.

### Ajouter ou modifier une catégorie

Tout le catalogue est défini dans
[`seed_data.py`](marketplace/backend/apps/categories/management/commands/seed_data.py)
(`TOP_LEVEL`, `SUBCATEGORIES`, `ATTRIBUTES`, `BRANDS_BY_CATEGORY`) et chargé par
`python manage.py seed_catalogue`.

- **Ajouter** : compléter `seed_data.py`, puis lancer `seed_catalogue`. Le
  frontend lit l'arbre des catégories depuis l'API ; seuls le menu du header
  (`frontend/src/data/headerMenu.ts` et ses libellés dans
  `frontend/src/i18n/fr.ts`) et les icônes
  (`frontend/src/components/CategoryShowcase.tsx`) sont à compléter à la main.
- **Règles des caractéristiques** : une clé déjà utilisée dans une autre
  catégorie (`rgb`, `color`…) garde le même `value_type`, car un filtre
  `attr_<clé>` s'applique à la clé dans toutes les catégories. Aucune option ne
  contient de virgule : la virgule sépare les valeurs d'un filtre.
- **Modifier l'existant** : `seed_catalogue` crée seulement ce qui manque ; il
  ne modifie jamais une ligne existante (ni les retouches faites dans l'admin).
  Renommer, déplacer une catégorie ou changer ses options demande une migration
  de données, comme
  [`0003_reparent_chaises_gaming.py`](marketplace/backend/apps/categories/migrations/0003_reparent_chaises_gaming.py).
- **Production** : Render lance `seed_catalogue` à chaque démarrage, donc les
  nouvelles catégories arrivent avec le déploiement. Pour les ajouter à Supabase
  sans attendre, depuis `marketplace/backend` avec le `DATABASE_URL` de
  production dans `.env` :

  ```sh
  DJANGO_SETTINGS_MODULE=config.settings.production REDIS_URL= python manage.py seed_catalogue
  ```

  Le cache de l'arbre des catégories est vidé automatiquement : le site affiche
  les nouvelles catégories dès la requête suivante.

## Connexion Google (OAuth)

1. Google Cloud Console → *Identifiants* → ID client OAuth **Application Web**.
2. *Origines JavaScript autorisées* : `http://localhost:5182` (dev) + l'URL du frontend en production (Vercel). Aucune URI de redirection n'est nécessaire (mode popup, `redirect_uri=postmessage`).
3. Backend (`marketplace/backend/.env` / Render) : `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`.
4. Frontend (`marketplace/frontend/.env.local` / Vercel) : `VITE_GOOGLE_CLIENT_ID`.

Sans ces variables, le bouton Google est masqué et l'API répond 503.

## Tests

```bash
# Backend
cd marketplace/backend
pytest --cov=apps

# Frontend (unit + composants)
cd marketplace/frontend
npm test
npm run typecheck
npm run lint

# E2E (Playwright — lancement auto du dev server)
cd marketplace/frontend
npm run test:e2e
```

Les tests E2E couvrent : inscription, connexion + MFA, accueil et recherche,
catalogue/filtres, contact produit, publication produit, modération admin,
signalements et page vendeurs. Ils utilisent des APIs mockées
(`tests/e2e/mocks.ts`) — aucun backend requis.

### Commandes de gestion (backend)

```bash
python manage.py seed_catalogue                # Catégories, caractéristiques et marques (crée seulement ce qui manque)
python manage.py seed_catalogue --categories   # Catégories + caractéristiques seulement
python manage.py seed_catalogue --brands       # Marques seulement
python manage.py rebuild_search_index          # Recalcule le vecteur FTS (titre, description, attributs, catégorie)
```

## CI/CD

Le workflow [`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml) tourne
à chaque push sur `main` et sur chaque pull request :

| Job | Vérifications |
|-----|---------------|
| Backend | Migrations manquantes (`makemigrations --check`), `pytest` avec couverture ≥ 80 % |
| Frontend | `typecheck`, `lint`, `vitest`, `build` |
| E2E | Playwright (Chromium) sur APIs mockées ; traces uploadées en cas d'échec |
| Docker | Build de l'image de production déployée sur Render |

Déploiement continu :
- **Frontend** : Vercel déploie via son intégration GitHub (`marketplace/frontend/vercel.json`).
- **API** : Render déploie `main` uniquement **après le succès de tous les checks** (`autoDeployTrigger: checksPass` dans `render.yaml`).

## Déploiement

La production tourne entièrement sur des offres gratuites :

| Besoin | Service |
|--------|---------|
| Frontend | Vercel (Hobby) |
| API Django | Render, plan `free` (Docker) |
| PostgreSQL | Supabase (offre gratuite) |
| Cache + limitation de débit | Table PostgreSQL `django_cache` (pas de Redis) |
| Images produits | Cloudflare R2 |
| Emails | SMTP (ex. Brevo) |

Au démarrage, le conteneur Render exécute `migrate`, `createcachetable` et
`seed_catalogue` (idempotents) avant gunicorn. Le service gratuit se met en
veille après 15 min sans trafic : la première requête suivante prend ~1 min.

Guide complet (variables d'environnement, Render, Vercel, auto-hébergement avec
nginx/TLS, backups) : [`marketplace/docs/DEPLOYMENT.md`](marketplace/docs/DEPLOYMENT.md).

## API Endpoints (v1)

### Authentification vendeur
- `POST /api/v1/auth/register/` — Créer un compte (actif immédiatement)
- `POST /api/v1/auth/login/` — Connexion (JWT)
- `POST /api/v1/auth/google/` — Connexion / inscription Google (code OAuth popup échangé côté serveur ; en-tête `X-Requested-With: XMLHttpRequest` requis ; `terms_accepted: true` pour créer un compte ; MFA respectée)
- `POST /api/v1/auth/token/refresh/` — Rafraîchir le token d'accès (rotation activée)
- `POST /api/v1/auth/mfa/verify/` — Vérifier code MFA
- `POST /api/v1/auth/logout/` — Déconnexion
- `POST /api/v1/auth/password/reset/` — Demande de réinitialisation
- `POST /api/v1/auth/password/reset/confirm/` — Confirmer la réinitialisation
- `GET|PATCH /api/v1/auth/me/` — Profil vendeur
- `POST /api/v1/auth/mfa/enable/` — Activer MFA
- `POST /api/v1/auth/mfa/disable/` — Désactiver MFA

### Catalogue & produits
- `GET /api/v1/categories/` — Arbre des catégories (2 niveaux)
- `GET /api/v1/categories/<slug>/attributes/` — Caractéristiques dynamiques
- `GET /api/v1/categories/<slug>/filter-options/` — Facettes dynamiques
- `GET /api/v1/brands/` — Marques
- `GET /api/v1/products/` — Annonces publiques. Filtres : `?q=`, `?category=<slug>` (famille ou sous-catégorie), `?brand=<uuid>`, `?brand_slug=`, `?condition=`, `?city=`, `?commune=`, `?shop=<slug>`, `?min_price=`, `?max_price=`, `?posted_within=<jours>`, `?has_images=true`, `?attr_<clé>=`, `?ordering=-price`. Pour `brand_slug`, `condition` et `attr_<clé>`, des valeurs séparées par des virgules sont combinées en OU ; plusieurs filtres se combinent en ET.
- `GET /api/v1/products/facets/?category=<slug>` — Marques, villes et états des annonces publiées de la catégorie, avec leur nombre, plus le nombre d'annonces par sous-catégorie
- `GET /api/v1/products/<slug>/` — Détail produit (incrément vues)
- `GET /api/v1/sellers/` — Boutiques publiques (actives + vérifiées)

### Suivi de contact & analytics
- `POST /api/v1/products/<slug>/contact/` — Enregistrer un clic Appel/WhatsApp
- `GET /api/v1/contacts/stats/` — Stats contacts par produit (auth)
- `GET /api/v1/analytics/sellers/me/` — Analytics vendeur (vues, contacts, top produits)
- `GET /api/v1/analytics/products/<uuid>/` — Analytics par produit
- `GET /api/v1/analytics/admin/` — Analytics plateforme (staff)

### Modération (staff)
- `GET /api/v1/admin/products/?status=<statut>` — File de modération
- `POST /api/v1/admin/products/<id>/moderate/` — Action : approve, reject, hide, restore
- `GET /api/v1/admin/stats/` — Statistiques modération
- `GET|POST /api/v1/auth/admin/sellers/` — Gestion vendeurs (liste filtrable) + modération (suspend, ban, unsuspend)
- `POST /api/v1/products/<slug>/report/` — Signalement public (7 motifs)
- `GET /api/v1/reports/` + `PATCH /api/v1/reports/<id>/` — Gestion des signalements

### SEO
- `GET /sitemap.xml` — Sitemap (produits, boutiques, catégories)
- `GET /robots.txt` — Règles crawlers

### Santé
- `GET /api/health/` — Vérification backend + PostgreSQL + cache

Documentation complète : http://localhost:8000/api/docs/ (Swagger privé en production).

## Phases de développement

- [x] Phase 1 — Foundation (scaffold, Docker, DB, Redis, CI)
- [x] Phase 2 — Authentification vendeur (JWT, MFA, Google)
- [x] Phase 3 — Seller / Shop / Dashboard
- [x] Phase 4 — Catalogue (catégories + caractéristiques dynamiques)
- [x] Phase 5 — Produits + upload images
- [x] Phase 6 — Marketplace (homepage, recherche, filtres, page produit)
- [x] Phase 7 — Contact (téléphone, WhatsApp, tracking)
- [x] Phase 8 — Administration & modération
- [x] Phase 9 — SEO (sitemap, structured data)
- [x] Phase 10 — Audit sécurité (pip-audit clean, npm audit runtime clean, JWT blacklist actif, Swagger privé en prod, fail-fast SECRET_KEY)
- [x] Phase 11 — Tests (unit + integration + E2E Playwright, couverture backend ≥ 80 % imposée en CI)
- [x] Phase 12 — Production (Render + Vercel + Supabase en offre gratuite ; option auto-hébergée avec nginx TLS, certbot, pg_dump, healthchecks)
- [x] CI/CD — GitHub Actions, déploiement Render conditionné au succès des checks

## Accessibilité

- Labels associés (`htmlFor`/`id`) sur tous les formulaires critiques (auth, MFA, mot de passe, sécurité, signalement)
- `aria-label` sur les contrôles icon-only (langue, devise, pagination, galerie, toasts)
- Dialogs Radix UI : focus trap, `role="dialog"`, fermeture Escape
- Toasts avec `aria-live="polite"` + `role="status"`
- Navigation clavier : contrastes AA, dark mode, focus rings Tailwind

## Design

- **UI** : Violet/blanc avec dark mode disponible (basculable)
- **Palette** : Primary `#7c3aed` (primary-600), accents lumineux
- **Typographies** : Space Grotesk (display/titres), Inter (corps)
- **Icônes** : Lucide React
- **Composants** : Radix UI (shadcn/ui)

## Licence

MIT
