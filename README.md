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

## Problèmes fréquents

- **« L'API ne répond pas »** : vérifier que `php artisan serve` et MySQL sont démarrés.
- **Port 5173 occupé** : fermer l'autre application. L'API n'autorise que cette adresse ;
  pour en changer, modifier `FRONTEND_URLS` dans `backend/.env`.
