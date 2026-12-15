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
| comptable@gesstock.test | password | Comptable |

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

## Images des fiches

Produits, catégories, fournisseurs et utilisateurs peuvent avoir une image (JPG, PNG ou WebP,
2 Mo au plus), ajoutée, changée ou retirée par l'administrateur dans la fenêtre « Modifier ».
Les fichiers sont dans `backend/storage/app/public` et servis par l'API (`/api/images/...`) :
aucune commande `storage:link` n'est nécessaire.

Les données de démonstration sont celles d'une **droguerie** : 36 produits en six familles (peinture,
plomberie, électricité, quincaillerie, entretien, jardinage) et six fournisseurs marocains fictifs.
Les photos des produits sont des photos libres de Wikimedia Commons ; leurs auteurs et licences sont
listés dans `backend/database/seeders/images/credits.md`. Elles sont copiées par
`php artisan migrate:fresh --seed`.

## Les trois rôles

| Rôle | Peut faire |
| --- | --- |
| Administrateur | Tout : fiches, comptes, commandes, comptabilité, clôtures, journal des actions, erreurs |
| Magasinier | Entrées et sorties de stock, inventaire, réception des commandes, consultation |
| Comptable | Comptabilité et clôtures ; consultation du reste, sans jamais modifier le stock |

La page **Comptabilité** donne, pour une période : valeur du stock, chiffre d'affaires, marge brute,
achats, pertes, écarts d'inventaire, rotation du stock et commandes en cours, avec un graphique par
mois, des tableaux par catégorie, fournisseur et produit (classement ABC, produits dormants),
un export CSV et l'impression de l'état de valorisation.

**Clôture mensuelle** : la valeur du stock à la fin du mois est figée et plus aucun mouvement ne
peut être daté dans ce mois. Seul un administrateur peut rouvrir le dernier mois clôturé.

**Journal des actions** (administrateur) : créations, modifications et suppressions de fiches,
comptes, commandes et clôtures, avec l'auteur et l'ancienne et la nouvelle valeur.

## Assistant

Le bouton « Assistant », en bas à droite de chaque page, ouvre une discussion qui répond aux questions sur GesStock à partir des vraies données : stock d'un produit, ruptures, alertes, ce qu'il faut commander, fournisseur d'un produit, mouvements du jour, meilleures ventes, produits dormants, valeur du stock, marge et chiffre d'affaires d'un mois, et « comment faire » (inventaire, clôture, commandes…).

- Il fonctionne sans intelligence artificielle ni service externe : il reconnaît les mots-clés de la question (accents, pluriels et petites fautes de frappe tolérés) dans `app/Services/Assistant.php`.
- Il ne fait que lire et respecte les rôles : la marge et le chiffre d'affaires sont réservés au comptable et à l'administrateur.
- Une question hors du projet reçoit « Cette question ne concerne pas GesStock » ; une question sur le stock mal comprise reçoit des exemples à essayer.
- Route : `POST /api/assistant` avec `{ "question": "…" }` (300 caractères au plus, 30 questions par minute).

## E-mails : alertes et mot de passe oublié

**Mot de passe oublié** : depuis l'écran de connexion, l'utilisateur reçoit un lien valable
60 minutes, utilisable une seule fois. Après le changement, ses autres sessions sont fermées.
La réponse est la même que l'adresse existe ou non, et un compte désactivé ne reçoit rien.

**Mailtrap** (boîte de test, aucun e-mail ne part vraiment) : créer un compte gratuit, ouvrir
« Sandbox », puis copier ses identifiants SMTP dans `backend/.env` :

```env
MAIL_MAILER=smtp
MAIL_HOST=sandbox.smtp.mailtrap.io
MAIL_PORT=2525
MAIL_USERNAME=identifiant-mailtrap
MAIL_PASSWORD=mot-de-passe-mailtrap
```

puis lancer `php artisan config:clear`. Tous les e-mails de l'application arrivent alors dans Mailtrap.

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
| `backend/app/Services/Comptabilite.php` | Indicateurs du comptable et valeur du stock à une date |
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
- Prix de vente : chaque sortie « vente » garde son prix réel (par défaut, celui de la fiche), pour un
  chiffre d'affaires et une marge exacts. Les ventes enregistrées avant cet ajout utilisent le prix de la fiche.
- Bon imprimable : sans référence saisie, il porte le numéro du mouvement (`MVT-0041`).

## Problèmes fréquents

- **« L'API ne répond pas »** : vérifier que `php artisan serve` et MySQL sont démarrés.
- **Port 5173 occupé** : fermer l'autre application. L'API n'autorise que cette adresse ;
  pour en changer, modifier `FRONTEND_URLS` dans `backend/.env`.
