<?php

namespace Database\Seeders;

use App\Models\Categorie;
use App\Models\Fournisseur;
use App\Models\Produit;
use App\Models\User;
use App\Services\StockService;
use Illuminate\Database\Seeder;
use Illuminate\Http\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(StockService $stock): void
    {
        config(['mail.default' => 'array']); // aucun e-mail de rupture pour l'historique de démonstration

        // Comptes de démonstration, à ne jamais utiliser en production.
        $admin = User::create([
            'name' => 'Mohamed El Kourdi', 'email' => 'admin@gesstock.test',
            'password' => 'password', 'role' => 'admin',
        ]);
        $magasinier = User::create([
            'name' => 'Anas Haddouche', 'email' => 'magasinier@gesstock.test',
            'password' => 'password', 'role' => 'magasinier',
        ]);
        User::create([
            'name' => 'Sara Amrani', 'email' => 'comptable@gesstock.test',
            'password' => 'password', 'role' => 'comptable',
        ]);

        $categories = collect([
            'Informatique' => 'Périphériques, stockage et accessoires',
            'Papeterie' => 'Papier, écriture et classement',
            'Impression' => "Toners, cartouches et consommables d'impression",
            'Entretien' => "Produits d'hygiène et de nettoyage",
            'Électricité' => 'Éclairage, prises et petit matériel électrique',
        ])->map(fn ($description, $nom) => Categorie::create(compact('nom', 'description')));

        $fournisseurs = collect([
            ['nom' => 'Souss Informatique', 'contact' => 'Youssef Aït Lahcen', 'telephone' => '05 28 84 21 37', 'email' => 'commercial@souss-informatique.ma', 'adresse' => '45, avenue Hassan II', 'ville' => 'Agadir'],
            ['nom' => 'Atlas Bureau', 'contact' => 'Karim Tazi', 'telephone' => '05 22 47 85 90', 'email' => 'ventes@atlas-bureau.ma', 'adresse' => '218, boulevard Zerktouni', 'ville' => 'Casablanca'],
            ['nom' => 'Propreté du Sud', 'contact' => 'Hassan Ouhammou', 'telephone' => '05 28 33 19 54', 'email' => 'commandes@proprete-sud.ma', 'adresse' => 'Zone industrielle, lot 37', 'ville' => 'Aït Melloul'],
            ['nom' => 'Électro Distribution', 'contact' => 'Omar El Fassi', 'telephone' => '05 24 43 66 02', 'email' => 'comptoir@electro-distribution.ma', 'adresse' => 'Rue Ibn Aïcha, Guéliz', 'ville' => 'Marrakech'],
            ['nom' => 'Papeterie Al Massira', 'contact' => 'Fatima Zahra Bennani', 'telephone' => '05 28 32 63 10', 'email' => 'contact@papeterie-almassira.ma', 'adresse' => 'Avenue Mokhtar Soussi, quartier Tarrast', 'ville' => 'Inezgane'],
            ['nom' => "Imprim'Express", 'contact' => 'Nadia Chraïbi', 'telephone' => '05 37 70 24 81', 'email' => 'service.client@imprim-express.ma', 'adresse' => '12, avenue Mohammed V', 'ville' => 'Rabat'],
        ])->map(fn ($f) => Fournisseur::create($f));

        // [catégorie, référence, nom, unité, achat, vente, seuil, fournisseur, mouvements récents, achats mensuels]
        // mouvement récent : [il y a N jours, quantité signée, motif de sortie]
        // achats mensuels : quantité achetée puis écoulée chaque mois de juin à octobre (0 = aucun).
        $produits = [
            ['Informatique', 'INF-001', 'Souris sans fil', 'pièce', 65, 99, 10, 0, [[28, 40], [21, -8, 'vente'], [12, -10, 'vente'], [5, 20], [2, -6, 'vente']], 30],
            ['Informatique', 'INF-002', 'Clavier AZERTY', 'pièce', 110, 169, 8, 0, [[27, 25], [18, -9, 'vente'], [6, -7, 'vente'], [1, -4, 'vente']], 18],
            ['Informatique', 'INF-003', 'Clé USB 64 Go', 'pièce', 45, 79, 15, 0, [[26, 60], [15, -22, 'vente'], [4, -12, 'vente'], [3, -2, 'perte']], 40],
            ['Informatique', 'INF-004', 'Câble HDMI 2 m', 'pièce', 28, 55, 10, 0, [[25, 30], [14, -18, 'vente'], [3, -12, 'vente']], 25],
            ['Informatique', 'INF-005', 'Casque avec micro', 'pièce', 145, 219, 4, 0, [[26, 20], [17, -6, 'vente'], [8, -5, 'vente'], [2, -3, 'vente']], 12],
            // Aucune vente depuis quatre mois : apparaît comme produit dormant chez le comptable.
            ['Informatique', 'INF-006', 'Disque dur externe 1 To', 'pièce', 520, 749, 3, 0, [[150, 12], [141, -4, 'vente'], [122, -3, 'vente']], 0],
            ['Papeterie', 'PAP-001', 'Ramette papier A4', 'ramette', 38, 52, 20, 1, [[28, 100], [20, -35, 'vente'], [9, -30, 'usage interne'], [6, 50], [1, -15, 'vente']], 80],
            ['Papeterie', 'PAP-002', 'Stylo bille bleu', 'boîte', 22, 35, 12, 1, [[24, 40], [13, -16, 'vente'], [5, -14, 'vente']], 25],
            ['Papeterie', 'PAP-003', 'Classeur à levier', 'pièce', 14.5, 25, 15, 1, [[23, 50], [11, -12, 'vente'], [2, -3, 'casse']], 30],
            ['Papeterie', 'PAP-004', 'Cahier 200 pages', 'pièce', 9.5, 16, 40, 4, [[27, 200], [19, -60, 'vente'], [10, -45, 'vente'], [3, -30, 'vente']], 150],
            ['Papeterie', 'PAP-005', 'Agrafeuse de bureau', 'pièce', 39, 65, 8, 4, [[25, 15], [12, -4, 'vente'], [4, -3, 'vente']], 8],
            ['Impression', 'IMP-001', 'Toner laser noir', 'pièce', 260, 390, 4, 5, [[24, 10], [15, -3, 'usage interne'], [7, -4, 'vente']], 6],
            ['Impression', 'IMP-002', "Cartouche d'encre couleur", 'pièce', 120, 185, 5, 5, [[23, 16], [13, -5, 'vente'], [5, -4, 'vente']], 10],
            ['Entretien', 'ENT-001', 'Gel désinfectant 500 ml', 'flacon', 18, 32, 10, 2, [[22, 36], [10, -20, 'vente'], [4, 24], [0, -8, 'vente']], 30],
            ['Entretien', 'ENT-002', 'Savon liquide 5 L', 'bidon', 55, 85, 5, 2, [[21, 12], [8, -7, 'usage interne'], [2, -5, 'vente']], 8],
            ['Entretien', 'ENT-003', 'Eau de Javel 1 L', 'flacon', 7.5, 13, 24, 2, [[22, 96], [14, -30, 'vente'], [6, -28, 'usage interne'], [1, -10, 'vente']], 70],
            ['Entretien', 'ENT-004', 'Sacs poubelle 100 L', 'rouleau', 18, 29, 15, 2, [[21, 40], [11, -14, 'vente'], [3, -12, 'vente']], 25],
            ['Électricité', 'ELE-001', 'Ampoule LED 12 W', 'pièce', 12, 22, 25, 3, [[27, 120], [16, -45, 'vente'], [7, -30, 'vente'], [1, -5, 'casse']], 90],
            ['Électricité', 'ELE-002', 'Multiprise 5 prises', 'pièce', 48, 79, 6, 3, [[20, 18], [9, -8, 'vente'], [0, -5, 'vente']], 12],
            ['Électricité', 'ELE-003', 'Rallonge 10 m', 'pièce', 75, 119, 4, 3, [], 0],
            ['Électricité', 'ELE-004', 'Piles AA (lot de 4)', 'lot', 16, 29, 20, 3, [[26, 80], [16, -25, 'vente'], [8, -20, 'vente'], [2, -11, 'vente']], 60],
        ];

        $aEnregistrer = collect();
        foreach ($produits as [$cat, $sku, $nom, $unite, $achat, $vente, $seuil, $f, $mouvements, $mensuel]) {
            $produit = Produit::create([
                'categorie_id' => $categories[$cat]->id, 'sku' => $sku, 'nom' => $nom, 'unite' => $unite,
                'prix_achat' => $achat, 'prix_vente' => $vente, 'seuil_alerte' => $seuil,
            ]);

            // Mois précédents : le stock acheté est entièrement écoulé avant le mois en cours,
            // donc les niveaux actuels ne dépendent que des mouvements récents.
            if ($mensuel) {
                foreach ([170, 140, 110, 80, 50] as $i => $jour) {
                    $quantite = (int) round($mensuel * [0.8, 0.9, 1.1, 1.0, 1.2][$i]);
                    $parts = [(int) round($quantite * 0.45), (int) round($quantite * 0.35)];
                    $parts[] = $quantite - array_sum($parts);
                    $aEnregistrer->push(['jours' => $jour, 'data' => [
                        'produit_id' => $produit->id, 'fournisseur_id' => $fournisseurs[$f]->id, 'type' => 'entree',
                        'quantite' => $quantite, 'motif' => 'approvisionnement',
                        // Les prix d'achat ont un peu augmenté depuis l'été.
                        'prix_unitaire' => round($achat * [0.93, 0.95, 0.97, 0.98, 1.0][$i], 2),
                        'reference_bon' => sprintf('BL-%s-%03d', $sku, $jour),
                        'date_mouvement' => today()->subDays($jour)->toDateString(),
                    ]]);
                    foreach ([4, 11, 19] as $k => $ecart) {
                        $motif = $k === 2 && in_array($cat, ['Papeterie', 'Entretien']) ? 'usage interne' : 'vente';
                        $aEnregistrer->push(['jours' => $jour - $ecart, 'data' => [
                            'produit_id' => $produit->id, 'type' => 'sortie', 'quantite' => $parts[$k], 'motif' => $motif,
                            // Deuxième vente du mois : remise de 5 % pour un client régulier.
                            'prix_vente' => $motif === 'vente' && $k === 1 ? round($vente * 0.95, 2) : null,
                            'date_mouvement' => today()->subDays($jour - $ecart)->toDateString(),
                        ]]);
                    }
                }
            }

            foreach ($mouvements as $m) {
                $aEnregistrer->push(['jours' => $m[0], 'data' => [
                    'produit_id' => $produit->id,
                    'fournisseur_id' => $m[1] > 0 ? $fournisseurs[$f]->id : null,
                    'type' => $m[1] > 0 ? 'entree' : 'sortie',
                    'quantite' => abs($m[1]),
                    'motif' => $m[2] ?? 'approvisionnement',
                    'reference_bon' => $m[1] > 0 ? sprintf('BL-%s-%02d', $sku, $m[0]) : null,
                    'date_mouvement' => today()->subDays($m[0])->toDateString(),
                ]]);
            }
        }

        foreach ($aEnregistrer->sortByDesc('jours') as $m) {
            $stock->enregistrer(array_filter($m['data'], fn ($v) => $v !== null), $m['data']['type'] === 'entree' ? $admin : $magasinier);
        }

        $this->images($categories, $fournisseurs);
    }

    /** Copie les illustrations de database/seeders/images sur le disque « public ». */
    private function images($categories, $fournisseurs): void
    {
        $disque = Storage::disk('public');
        foreach (['produits', 'categories', 'fournisseurs', 'utilisateurs'] as $dossier) {
            $disque->deleteDirectory($dossier); // images de l'ancienne démonstration
        }
        $copier = function ($modele, string $dossier, string $nom) use ($disque) {
            $source = __DIR__."/images/$dossier/$nom.png";
            if (is_file($source)) {
                $modele->forceFill(['image' => $disque->putFile($dossier, new File($source))])->save();
            }
        };
        Produit::all()->each(fn ($p) => $copier($p, 'produits', strtolower($p->sku)));
        $categories->each(fn ($c) => $copier($c, 'categories', Str::slug($c->nom)));
        $fournisseurs->each(fn ($f) => $copier($f, 'fournisseurs', Str::slug(str_replace("'", ' ', $f->nom))));
    }
}
