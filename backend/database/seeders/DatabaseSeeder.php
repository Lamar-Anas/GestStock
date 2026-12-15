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

        // Droguerie : six familles de produits, chacune avec son fournisseur habituel.
        $categories = collect([
            'Peinture' => 'Peintures, vernis, enduits et accessoires de peinture',
            'Plomberie' => 'Tuyaux, raccords, étanchéité et équipements sanitaires',
            'Électricité' => 'Câblage, appareillage et éclairage',
            'Quincaillerie' => 'Fixation, serrurerie, outillage et colles',
            'Entretien' => 'Détergents, solvants et accessoires de ménage',
            'Jardinage' => 'Petit jardinage, cordes, moustiquaires et divers',
        ])->map(fn ($description, $nom) => Categorie::create(compact('nom', 'description')));

        $fournisseurs = collect([
            ['nom' => 'Peintures du Souss', 'contact' => 'Brahim Oubella', 'telephone' => '05 28 22 47 15', 'email' => 'commercial@peintures-souss.ma', 'adresse' => 'Zone industrielle Tassila, lot 112', 'ville' => 'Agadir'],
            ['nom' => 'Sanitaire Atlas', 'contact' => 'Karim Tazi', 'telephone' => '05 22 47 85 90', 'email' => 'ventes@sanitaire-atlas.ma', 'adresse' => '218, boulevard Zerktouni', 'ville' => 'Casablanca'],
            ['nom' => 'Électro Distribution', 'contact' => 'Omar El Fassi', 'telephone' => '05 24 43 66 02', 'email' => 'comptoir@electro-distribution.ma', 'adresse' => 'Rue Ibn Aïcha, Guéliz', 'ville' => 'Marrakech'],
            ['nom' => 'Quincaillerie Al Amal', 'contact' => 'Fatima Zahra Bennani', 'telephone' => '05 28 32 63 10', 'email' => 'contact@quincaillerie-alamal.ma', 'adresse' => 'Avenue Mokhtar Soussi, quartier Tarrast', 'ville' => 'Inezgane'],
            ['nom' => 'Droguerie Centrale du Sud', 'contact' => 'Hassan Ouhammou', 'telephone' => '05 28 33 19 54', 'email' => 'commandes@droguerie-centrale-sud.ma', 'adresse' => 'Zone industrielle, lot 37', 'ville' => 'Aït Melloul'],
            ['nom' => 'Argana Jardin', 'contact' => 'Lahcen Idrissi', 'telephone' => '05 28 85 14 62', 'email' => 'contact@argana-jardin.ma', 'adresse' => 'Route de Marrakech, km 3', 'ville' => 'Taroudant'],
        ])->map(fn ($f) => Fournisseur::create($f));

        // [catégorie, référence, nom, unité, achat, vente, seuil, fournisseur, mouvements récents, achats mensuels]
        // mouvement récent : [il y a N jours, quantité signée, motif de sortie]
        // achats mensuels : quantité achetée puis écoulée chaque mois de juin à octobre (0 = aucun).
        $produits = [
            ['Peinture', 'PEI-001', 'Peinture acrylique blanche 5 L', 'pot', 95, 149, 8, 0, [[27, 30], [18, -9, 'vente'], [9, -8, 'vente'], [3, -6, 'vente']], 25],
            ['Peinture', 'PEI-002', 'Peinture glycéro brillante 1 L', 'pot', 48, 75, 6, 0, [[25, 24], [14, -7, 'vente'], [5, -5, 'vente']], 15],
            ['Peinture', 'PEI-003', 'Pinceau plat 50 mm', 'pièce', 9, 18, 20, 0, [[26, 80], [16, -25, 'vente'], [6, -20, 'vente'], [1, -3, 'casse']], 60],
            ['Peinture', 'PEI-004', 'Rouleau à peinture 180 mm', 'pièce', 22, 39, 10, 0, [[24, 30], [13, -12, 'vente'], [4, -10, 'vente']], 20],
            ['Peinture', 'PEI-005', 'Ruban de masquage 48 mm', 'rouleau', 8, 15, 24, 0, [[23, 72], [12, -20, 'vente'], [2, -15, 'usage interne']], 50],
            ['Peinture', 'PEI-006', 'Papier de verre grain 120', 'feuille', 1.5, 3, 50, 0, [[22, 200], [11, -60, 'vente'], [3, -45, 'vente']], 150],
            ['Plomberie', 'PLO-001', 'Tube PVC Ø 40 mm (2 m)', 'barre', 24, 39, 15, 1, [[26, 50], [15, -18, 'vente'], [5, -14, 'vente']], 40],
            ['Plomberie', 'PLO-002', 'Coude galvanisé 90° 1/2"', 'pièce', 9, 16, 50, 1, [[26, 200], [15, -70, 'vente'], [5, -55, 'vente']], 150],
            ['Plomberie', 'PLO-003', 'Ruban téflon 12 mm', 'rouleau', 2.5, 5, 40, 1, [[24, 150], [12, -50, 'vente'], [2, -62, 'vente']], 120],
            ['Plomberie', 'PLO-004', 'Mastic silicone blanc 280 ml', 'cartouche', 22, 38, 12, 1, [[23, 40], [10, -14, 'vente'], [1, -8, 'vente']], 30],
            ['Plomberie', 'PLO-005', 'Mitigeur lavabo chromé', 'pièce', 180, 279, 3, 1, [[28, 8], [17, -2, 'vente'], [7, -2, 'vente']], 6],
            ['Plomberie', 'PLO-006', 'Flexible de douche 1,5 m', 'pièce', 35, 59, 6, 1, [[22, 20], [12, -12, 'vente'], [3, -8, 'vente']], 15],
            ['Électricité', 'ELE-001', 'Ampoule E27 60 W', 'pièce', 8, 15, 25, 2, [[27, 120], [16, -45, 'vente'], [7, -30, 'vente'], [1, -5, 'casse']], 90],
            ['Électricité', 'ELE-002', 'Multiprise 5 prises', 'pièce', 48, 79, 6, 2, [[20, 18], [9, -8, 'vente'], [0, -5, 'vente']], 12],
            ['Électricité', 'ELE-003', 'Rallonge 10 m', 'pièce', 75, 119, 4, 2, [], 0],
            ['Électricité', 'ELE-004', 'Interrupteur double', 'pièce', 18, 32, 15, 2, [[25, 60], [14, -20, 'vente'], [4, -18, 'vente']], 45],
            ['Électricité', 'ELE-005', 'Fil de cuivre 2,5 mm² (100 m)', 'bobine', 380, 520, 3, 2, [[26, 8], [12, -3, 'vente'], [2, -2, 'vente']], 5],
            ['Électricité', 'ELE-006', 'Ruban adhésif toilé 50 mm', 'rouleau', 4, 8, 30, 2, [[24, 120], [13, -40, 'vente'], [3, -30, 'vente']], 90],
            ['Quincaillerie', 'QUI-001', 'Vis à bois 4 × 40 (boîte de 200)', 'boîte', 28, 45, 10, 3, [[25, 40], [14, -12, 'vente'], [4, -10, 'vente']], 30],
            ['Quincaillerie', 'QUI-002', 'Chevilles nylon 8 mm (sachet de 100)', 'sachet', 12, 22, 15, 3, [[24, 50], [13, -20, 'vente'], [3, -18, 'vente']], 40],
            ['Quincaillerie', 'QUI-003', 'Cadenas laiton 40 mm', 'pièce', 45, 75, 6, 3, [[23, 20], [11, -6, 'vente'], [2, -4, 'vente']], 12],
            // Aucune vente depuis quatre mois : apparaît comme produit dormant chez le comptable.
            ['Quincaillerie', 'QUI-004', 'Scie à métaux', 'pièce', 60, 95, 3, 3, [[150, 12], [141, -4, 'vente'], [122, -3, 'vente']], 0],
            ['Quincaillerie', 'QUI-005', 'Tournevis plat 6 mm', 'pièce', 18, 32, 5, 3, [[26, 18], [15, -6, 'vente'], [5, -5, 'vente']], 12],
            ['Quincaillerie', 'QUI-006', 'Mètre ruban 5 m', 'pièce', 25, 42, 8, 3, [[22, 30], [10, -10, 'vente'], [1, -9, 'vente']], 20],
            ['Quincaillerie', 'QUI-007', 'Marteau de menuisier', 'pièce', 55, 89, 5, 3, [[27, 15], [16, -5, 'vente'], [6, -4, 'vente']], 10],
            ['Entretien', 'ENT-001', 'Esprit de sel (acide chlorhydrique) 1 L', 'flacon', 9, 16, 20, 4, [[22, 96], [14, -30, 'vente'], [6, -28, 'vente'], [1, -10, 'vente']], 70],
            ['Entretien', 'ENT-002', 'Essence de térébenthine 1 L', 'flacon', 26, 42, 10, 4, [[21, 30], [11, -12, 'vente'], [3, -9, 'usage interne']], 20],
            ['Entretien', 'ENT-003', 'Ventouse débouche-évier', 'pièce', 15, 28, 10, 4, [[21, 24], [8, -14, 'vente'], [2, -10, 'vente']], 20],
            ['Entretien', 'ENT-004', 'Éponges grattantes (lot de 5)', 'lot', 6, 12, 20, 4, [[23, 80], [12, -25, 'vente'], [4, -20, 'vente']], 60],
            ['Entretien', 'ENT-005', 'Balai brosse', 'pièce', 18, 32, 6, 4, [[25, 20], [13, -6, 'vente'], [3, -4, 'vente']], 12],
            ['Entretien', 'ENT-006', 'Gants de travail enduits', 'paire', 7, 14, 20, 4, [[24, 60], [12, -18, 'vente'], [2, -15, 'vente']], 45],
            ['Jardinage', 'JAR-001', 'Terreau universel 20 L', 'sac', 28, 45, 10, 5, [[26, 40], [15, -14, 'vente'], [5, -12, 'vente']], 30],
            ['Jardinage', 'JAR-002', "Tuyau d'arrosage 25 m", 'pièce', 120, 189, 3, 5, [[27, 10], [16, -3, 'vente'], [6, -3, 'vente']], 6],
            ['Jardinage', 'JAR-003', 'Sécateur', 'pièce', 45, 79, 4, 5, [[24, 12], [12, -4, 'vente'], [2, -3, 'vente']], 8],
            ['Jardinage', 'JAR-004', 'Corde nylon 10 m', 'pièce', 15, 28, 8, 5, [[23, 30], [10, -10, 'vente'], [1, -6, 'vente']], 20],
            ['Jardinage', 'JAR-005', 'Moustiquaire fenêtre 1,5 × 2 m', 'pièce', 25, 45, 6, 5, [[20, 24], [8, -10, 'vente'], [0, -8, 'vente']], 15],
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
                        $motif = $k === 2 && $cat === 'Entretien' ? 'usage interne' : 'vente';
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

    /** Copie les images de database/seeders/images (photos libres, voir credits.md) sur le disque « public ». */
    private function images($categories, $fournisseurs): void
    {
        $disque = Storage::disk('public');
        foreach (['produits', 'categories', 'fournisseurs', 'utilisateurs'] as $dossier) {
            $disque->deleteDirectory($dossier); // images de l'ancienne démonstration
        }
        $copier = function ($modele, string $dossier, string $nom) use ($disque) {
            $source = collect(glob(__DIR__."/images/$dossier/$nom.{jpg,png}", GLOB_BRACE))->first();
            if ($source) {
                $modele->forceFill(['image' => $disque->putFile($dossier, new File($source))])->save();
            }
        };
        Produit::all()->each(fn ($p) => $copier($p, 'produits', strtolower($p->sku)));
        // Chaque catégorie prend la photo d'un de ses produits.
        $photos = ['Peinture' => 'pei-004', 'Plomberie' => 'plo-005', 'Électricité' => 'ele-001', 'Quincaillerie' => 'qui-007', 'Entretien' => 'ent-005', 'Jardinage' => 'jar-002'];
        $categories->each(fn ($c) => $copier($c, 'produits', $photos[$c->nom]));
        $fournisseurs->each(fn ($f) => $copier($f, 'fournisseurs', Str::slug(str_replace("'", ' ', $f->nom))));
    }
}
