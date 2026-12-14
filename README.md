# GesStock

Gestion de stock et des produits : interface React, API REST Laravel, base MySQL/MariaDB.
Projet de Mohamed El Kourdi et Anas Haddouche, EST Agadir, décembre 2026.

## Prérequis

- PHP 8.2 ou plus et Composer
- Node.js LTS et npm
- MySQL ou MariaDB (XAMPP ou Laragon)

## Installation

1. Démarrer MySQL, puis créer la base :

   ```sql
   CREATE DATABASE gesstock CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

2. Installer l'API, dans `backend/` :

   ```bash
   composer install
   cp .env.example .env      # puis adapter DB_USERNAME et DB_PASSWORD si besoin
   php artisan key:generate
   php artisan migrate --seed
   ```

3. Installer l'interface, dans `frontend/` :

   ```bash
   npm install
   ```

## Lancement

MySQL doit être démarré. Ouvrir deux terminaux :

```bash
cd backend && php artisan serve     # http://127.0.0.1:8000
cd frontend && npm run dev          # http://localhost:5173
```

Ouvrir http://localhost:5173.

| Compte de démonstration | Mot de passe | Rôle |
| --- | --- | --- |
| admin@gesstock.test | password | Administrateur |
| magasinier@gesstock.test | password | Magasinier |

Remettre les données de démonstration à zéro (efface toutes les données de la base `gesstock`) :

```bash
php artisan migrate:fresh --seed
```

Les dates des mouvements sont calculées à partir du jour où cette commande est lancée.

## Avec Docker

Autre façon d'installer le projet, sans PHP, Node.js ni MySQL sur le poste. Docker Desktop suffit.
Cette configuration n'a pas encore été exécutée : Docker n'était pas installé sur le poste de développement.

1. Copier `.env.example` en `.env` à la racine et choisir `DB_PASSWORD`.
2. Créer la clé de l'application, puis copier le résultat dans `APP_KEY` :

   ```bash
   docker run --rm php:8.2-cli php -r "echo 'base64:'.base64_encode(random_bytes(32));"
   ```

3. Démarrer, puis charger une fois les données de démonstration :

   ```bash
   docker compose up -d --build
   docker compose exec api php artisan db:seed --force
   ```

Application : http://localhost:8080. Boîte de réception de test pour les alertes : http://localhost:8025.

## Alertes par e-mail

Quand un mouvement fait passer un produit à zéro, un e-mail part aux administrateurs actifs.
Par défaut (`MAIL_MAILER=log`), il est seulement écrit dans `backend/storage/logs/laravel.log`.
Pour un envoi réel, remplir `MAIL_MAILER=smtp`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`,
`MAIL_PASSWORD` et `MAIL_FROM_ADDRESS` dans `backend/.env`. Les comptes administrateurs doivent
aussi avoir une vraie adresse.

## Sauvegardes

```bash
php artisan sauvegarde             # crée une sauvegarde et garde les 14 dernières
php artisan sauvegarde:restaurer   # remet la plus récente, après confirmation
```

Les fichiers sont dans `backend/storage/app/private/sauvegardes`. Les copier régulièrement sur un
autre support : elles ne protègent pas d'une panne du disque.

Pour une sauvegarde chaque jour à 12 h 30 :

- **Docker** : rien à faire, le service `planificateur` s'en charge (`HEURE_SAUVEGARDE` change l'heure).
- **Sans Docker** : laisser tourner `php artisan schedule:work`, ou créer une tâche Windows.
  Le poste et MySQL doivent être allumés à cette heure.

## Suivi des erreurs

Les pannes de l'API et de l'interface sont regroupées dans la page **Erreurs** (administrateur).
Les refus normaux, comme un stock insuffisant, n'y figurent pas. Si la base est arrêtée, l'erreur
est seulement dans `backend/storage/logs/laravel.log`.

## Tests

```bash
cd backend && php artisan test
```

Les tests utilisent une base SQLite en mémoire et ne touchent pas à MySQL.
Ils couvrent les scénarios de recette et les règles de gestion du cahier des charges.

## Organisation du code

| Emplacement | Rôle |
| --- | --- |
| `backend/routes/api.php` | Routes et droits par rôle |
| `backend/app/Services/StockService.php` | Seul endroit qui modifie le stock : transaction et verrou |
| `backend/app/Services/InventaireService.php` | Corrections créées par un inventaire |
| `backend/app/Services/CommandeService.php` | Propositions, commandes et réceptions |
| `backend/app/Console/Commands` | Sauvegarde et restauration |
| `docker/`, `docker-compose.yml` | Installation avec Docker |
| `backend/app/Http/Requests` | Validation des données |
| `backend/app/Http/Controllers/Api` | Contrôleurs |
| `backend/database/seeders/DatabaseSeeder.php` | Données de démonstration |
| `frontend/src/api` | Client Axios, jeton et lecture des erreurs |
| `frontend/src/pages` | Un fichier par écran |
| `frontend/src/components/PageFiches.jsx` | Liste et formulaires communs aux fiches |

## Choix par rapport au cahier des charges

- `mouvements_stock` a une colonne de plus, `reference_bon` : BF-12 demande la référence du bon
  de livraison, mais la table du chapitre 7.5 ne la prévoit pas.
- Le motif « correction » existe pour les entrées et les sorties. Il applique RG-06 (mouvement
  inverse motivé) : une explication est obligatoire et le fournisseur devient facultatif.
- Valeur du stock : calculée au coût moyen pondéré, et non au prix d'achat de la fiche. Une entrée
  modifie le coût moyen ; une sortie ou une correction ne le change pas. Changer le prix d'achat
  ne change donc plus la valeur du stock existant. Les produits créés avant cet ajout partent de leur prix d'achat.
- Inventaire : chaque écart crée un mouvement « correction ». Si le stock a changé pendant le
  comptage, la validation est refusée et le produit est à recompter.
- Commandes : une seule réception par commande. Si la livraison est incomplète, le produit est proposé à nouveau s'il est encore sous son seuil.
- `users.derniere_connexion` : colonne ajoutée pour afficher le dernier accès sur la page Utilisateurs.
- « Mot de passe oublié ? » : l'application n'envoie pas d'e-mail ; l'écran invite à demander un nouveau mot de passe à un administrateur.
- Bon imprimable : sans référence saisie, il porte le numéro du mouvement (`MVT-0041`).

## Problèmes fréquents

- **« L'API ne répond pas »** : vérifier que `php artisan serve` et MySQL sont démarrés.
- **Port 5173 occupé** : fermer l'autre application. L'API n'autorise que cette adresse ;
  pour en changer, modifier `FRONTEND_URLS` dans `backend/.env`.
