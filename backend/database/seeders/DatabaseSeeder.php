<?php

namespace Database\Seeders;

use App\Models\Categorie;
use App\Models\Fournisseur;
use App\Models\Produit;
use App\Models\User;
use App\Services\StockService;
use Illuminate\Database\Seeder;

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

        $categories = collect([
            'Informatique' => 'Périphériques et accessoires',
            'Papeterie' => 'Fournitures de bureau',
            'Entretien' => "Produits d'hygiène et de nettoyage",
            'Électricité' => 'Éclairage et petit matériel électrique',
        ])->map(fn ($description, $nom) => Categorie::create(compact('nom', 'description')));

        $fournisseurs = collect([
            ['nom' => 'Souss Informatique', 'contact' => 'Service commercial', 'telephone' => '0528 00 00 01', 'email' => 'contact@souss-info.test', 'adresse' => 'Avenue Hassan II', 'ville' => 'Agadir'],
            ['nom' => 'Atlas Bureau', 'contact' => 'Service des ventes', 'telephone' => '0522 00 00 02', 'email' => 'ventes@atlas-bureau.test', 'adresse' => 'Boulevard Zerktouni', 'ville' => 'Casablanca'],
            ['nom' => 'Propreté du Sud', 'contact' => null, 'telephone' => '0528 00 00 03', 'email' => null, 'adresse' => 'Zone industrielle', 'ville' => 'Aït Melloul'],
            ['nom' => 'Électro Distribution', 'contact' => 'Comptoir', 'telephone' => '0524 00 00 04', 'email' => 'comptoir@electro-dist.test', 'adresse' => null, 'ville' => 'Marrakech'],
        ])->map(fn ($f) => Fournisseur::create($f));

        // [catégorie, référence, nom, unité, achat, vente, seuil, fournisseur, mouvements]
        // mouvement : [il y a N jours, quantité signée, motif de sortie]
        $produits = [
            ['Informatique', 'INF-001', 'Souris sans fil', 'pièce', 65, 99, 10, 0, [[28, 40], [21, -8, 'vente'], [12, -10, 'vente'], [5, 20], [2, -6, 'vente']]],
            ['Informatique', 'INF-002', 'Clavier AZERTY', 'pièce', 110, 169, 8, 0, [[27, 25], [18, -9, 'vente'], [6, -7, 'vente'], [1, -4, 'vente']]],
            ['Informatique', 'INF-003', 'Clé USB 64 Go', 'pièce', 45, 79, 15, 0, [[26, 60], [15, -22, 'vente'], [4, -12, 'vente'], [3, -2, 'perte']]],
            ['Informatique', 'INF-004', 'Câble HDMI 2 m', 'pièce', 28, 55, 10, 0, [[25, 30], [14, -18, 'vente'], [3, -12, 'vente']]],
            ['Papeterie', 'PAP-001', 'Ramette papier A4', 'ramette', 38, 52, 20, 1, [[28, 100], [20, -35, 'vente'], [9, -30, 'usage interne'], [6, 50], [1, -15, 'vente']]],
            ['Papeterie', 'PAP-002', 'Stylo bille bleu', 'boîte', 22, 35, 12, 1, [[24, 40], [13, -16, 'vente'], [5, -14, 'vente']]],
            ['Papeterie', 'PAP-003', 'Classeur à levier', 'pièce', 14.5, 25, 15, 1, [[23, 50], [11, -12, 'vente'], [2, -3, 'casse']]],
            ['Entretien', 'ENT-001', 'Gel désinfectant 500 ml', 'flacon', 18, 32, 10, 2, [[22, 36], [10, -20, 'vente'], [4, 24], [0, -8, 'vente']]],
            ['Entretien', 'ENT-002', 'Savon liquide 5 L', 'bidon', 55, 85, 5, 2, [[21, 12], [8, -7, 'usage interne'], [2, -5, 'vente']]],
            ['Électricité', 'ELE-001', 'Ampoule LED 12 W', 'pièce', 12, 22, 25, 3, [[27, 120], [16, -45, 'vente'], [7, -30, 'vente'], [1, -5, 'casse']]],
            ['Électricité', 'ELE-002', 'Multiprise 5 prises', 'pièce', 48, 79, 6, 3, [[20, 18], [9, -8, 'vente'], [0, -5, 'vente']]],
            ['Électricité', 'ELE-003', 'Rallonge 10 m', 'pièce', 75, 119, 4, 3, []],
        ];

        $aEnregistrer = collect();
        foreach ($produits as [$cat, $sku, $nom, $unite, $achat, $vente, $seuil, $f, $mouvements]) {
            $produit = Produit::create([
                'categorie_id' => $categories[$cat]->id, 'sku' => $sku, 'nom' => $nom, 'unite' => $unite,
                'prix_achat' => $achat, 'prix_vente' => $vente, 'seuil_alerte' => $seuil,
            ]);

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
            $stock->enregistrer($m['data'], $m['data']['type'] === 'entree' ? $admin : $magasinier);
        }
    }
}
