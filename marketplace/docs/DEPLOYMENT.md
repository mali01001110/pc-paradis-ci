# Déploiement PC Paradis

Guide de mise en production (HTTPS, backups, monitoring).

## Prérequis

- Serveur Ubuntu/Debian avec Docker + Docker Compose v2
- Nom de domaine (ex: `pcparadis.ci`) pointant vers le serveur (A record)
- Ports 80 et 443 ouverts

## 1. Préparer l'environnement

```bash
cp .env.example .env
```

Variables de production à définir dans `.env` :

| Variable | Description |
|---|---|
| `DJANGO_SECRET_KEY` | Clé secrète forte (requis, pas de fallback) |
| `ALLOWED_HOSTS` | `pcparadis.ci,api.pcparadis.ci` |
| `CORS_ALLOWED_ORIGINS` | `https://pcparadis.ci` |
| `CSRF_TRUSTED_ORIGINS` | `https://pcparadis.ci` |
| `DB_PASSWORD` | Mot de passe PostgreSQL fort |
| `EMAIL_BACKEND` | SMTP backend (ex: Resend, Brevo) |
| `FRONTEND_URL` | `https://pcparadis.ci` |

```bash
python -c "import secrets; print(secrets.token_urlsafe(50))"  # générer DJANGO_SECRET_KEY
```

## Premier déploiement

```bash
# 1. Construire et démarrer (HTTP d'abord, pour le défi ACME)
docker compose -f docker-compose.prod.yml --env-file .env up -d --build

# 2. Émettre le certificat Let's Encrypt (remplacer pcparadis.ci par votre domaine)
docker compose -f docker-compose.prod.yml run --rm certbot certonly \
  --webroot -w /var/www/certbot -d pcparadis.ci -d www.pcparadis.ci \
  --email admin@pcparadis.ci --agree-tos --no-eff-email

# 3. Redémarrer nginx pour activer HTTPS
docker compose -f docker-compose.prod.yml restart nginx
```

## HTTPS (renouvellement automatique)

Le service `certbot` renouvelle tous les 12h via webroot.
Vérification manuelle : `docker compose -f docker-compose.prod.yml exec certbot certbot certificates`

## Backups

Automatique (dans le compose) : dump gzip quotidien dans `./backups`, rétention 14 jours.
Script manuel/cron :

```bash
sh infrastructure/backup.sh          # dump + purge >14 jours
sh infrastructure/restore.sh backups/pcparadis_20260925.sql.gz
```

Cron recommandé : `0 3 * * * /srv/marketplace/infrastructure/backup.sh`

## Monitoring

- **Health check applicatif** : `GET /api/health/` → vérifie backend + PostgreSQL + cache (503 si dégradé)
- Docker healthchecks sur `backend`, `nginx`, `db`, `redis` (`docker compose ps`)
- Uptime externe (UptimeRobot / Better Stack) : surveiller `https://pcparadis.ci/api/health/`
- Logs : `docker compose logs -f backend` (erreurs Django dans `django.security.log`)

## Commandes courantes

```bash
# Déployer / mettre à jour
docker compose -f docker-compose.prod.yml --env-file .env up -d --build

# Logs
docker compose -f docker-compose.prod.yml logs -f backend

# Créer un admin Django
docker compose -f docker-compose.prod.yml exec backend python manage.py createsuperuser

# Collectstatic (déjà fait à l'image build)
docker compose -f docker-compose.prod.yml exec backend python manage.py collectstatic --noinput
```

## Checklist de mise en production

- [ ] `.env` avec `DJANGO_SECRET_KEY` fort (`python -c "import secrets; print(secrets.token_urlsafe(50))"`)
- [ ] `DEBUG=false`, `ALLOWED_HOSTS` restreint au domaine
- [ ] Certificats TLS émis (certbot webroot), renouvellement auto actif
- [ ] `python manage.py check --deploy` sans erreur
- [ ] Cron backup.sh actif + restauration testée
- [ ] `/api/health/` surveillé (HTTP 200)

## Déployer le backend sur Render (100 % gratuit)

Le Blueprint à la racine du dépôt (`render.yaml`) crée **un seul service web
sur le plan gratuit** de Render. Aucun service payant n'est nécessaire :

| Besoin | Service gratuit |
|---|---|
| API Django | Render, plan `free` |
| PostgreSQL | Supabase, offre gratuite |
| Cache + limitation de débit | Table PostgreSQL `django_cache` (pas de Redis) |
| Frontend | Vercel, offre Hobby |
| Images produits | Cloudflare R2, offre gratuite (10 Go) |
| Emails | SMTP gratuit (ex. Brevo, 300 emails/jour) |

- **Pas de Redis** : sans `REDIS_URL`, le cache Django est stocké dans la table
  PostgreSQL `django_cache`, partagée par tous les workers gunicorn (limites de
  débit et invalidation du cache cohérentes). Pour revenir à Redis plus tard,
  il suffit de définir `REDIS_URL`, sans changer le code.
- **Pas de Celery** : l'application ne définit aucune tâche Celery (les emails
  sont envoyés directement). Les workers Celery/Beat ont donc été retirés.
- **Pas de pré-déploiement** (non disponible en gratuit) : au démarrage, le
  conteneur exécute `migrate`, `createcachetable` puis `seed_catalogue`
  (tous idempotents) avant gunicorn.

Limites de l'offre gratuite à connaître :
- Render met le service en veille après 15 min sans trafic ; la première
  requête suivante prend ~1 min (démarrage + migrations).
- Supabase met en pause un projet gratuit inactif pendant 7 jours (le
  réactiver depuis le tableau de bord).
- Le disque Render est éphémère : configurer R2 pour les images (étape 2).

1. Dans Render, créer un Blueprint pour ce dépôt et appliquer `render.yaml`.
   Si une ancienne variable `REDIS_URL` existe dans le groupe
   `pc-paradis-production`, la supprimer, et supprimer les anciens services
   `pc-paradis-celery` et `pc-paradis-celery-beat` s'ils existent encore.
2. Renseigner les variables demandées dans le groupe `pc-paradis-production` :
   - `DATABASE_URL` : URL PostgreSQL Supabase accessible depuis Render, avec
     SSL. Utiliser une URL de connexion ou de pooler accessible depuis
     l'extérieur et encoder les caractères spéciaux du mot de passe.
   - `DJANGO_ADMIN_URL` : chemin de l'interface d'administration, par exemple
     `admin/`. `DJANGO_ADMIN_USERNAME` doit être l'adresse email de connexion
     de l'administrateur; `DJANGO_ADMIN_PASSWORD` est son mot de passe.
     L'application ne crée pas automatiquement le compte.
   - `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS` et `CSRF_TRUSTED_ORIGINS` :
     domaines publics du frontend (les origines doivent inclure `https://`).
   - SMTP : `EMAIL_HOST`, `EMAIL_HOST_USER` et `EMAIL_HOST_PASSWORD`.
   - Stockage S3/R2 : `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`,
     `AWS_STORAGE_BUCKET_NAME`, `AWS_S3_ENDPOINT_URL`,
     `AWS_S3_REGION_NAME` et `AWS_S3_CUSTOM_DOMAIN`. Configurer le bucket et
     son domaine pour la lecture publique des images; ne pas utiliser le
     système de fichiers du service, qui est éphémère.
   - Google : `GOOGLE_OAUTH_CLIENT_ID` et `GOOGLE_OAUTH_CLIENT_SECRET`.
3. Le Blueprint génère `DJANGO_SECRET_KEY`. Le service vérifie
   `GET /api/health/` (backend + PostgreSQL + cache).
4. Dans l'environnement de build du frontend (Vercel), définir `VITE_API_URL`
   sur l'origine Render de l'API (par exemple
   `https://pc-paradis-api.onrender.com`, sans `/api/v1`) et
   `VITE_GOOGLE_CLIENT_ID`, puis reconstruire le frontend.
5. Le plan gratuit n'a pas de Shell Render : créer le compte administrateur
   depuis votre machine, avec les réglages de production pointant vers
   Supabase (`backend/.env` doit contenir le même `DATABASE_URL`) :

   ```sh
   cd backend
   DJANGO_SETTINGS_MODULE=config.settings.production REDIS_URL=    python manage.py createsuperuser --email admin@exemple.ci
   ```

Pour un domaine API personnalisé, ajouter son nom d'hôte à `ALLOWED_HOSTS` et
son origine HTTPS à `CSRF_TRUSTED_ORIGINS`. Render ajoute automatiquement son
propre nom d'hôte à `ALLOWED_HOSTS`.
