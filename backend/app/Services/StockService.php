<?php

namespace App\Services;

use App\Models\Cloture;
use App\Models\MouvementStock;
use App\Models\Produit;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** Seul point de l'application qui modifie quantite_stock (RG-05) et cout_moyen. */
class StockService
{
    public function __construct(private AlerteRupture $alerte) {}

    public function enregistrer(array $data, User $user): MouvementStock
    {
        $verrou = Cloture::verrou();
        if ($verrou && ($data['date_mouvement'] ?? today()->toDateString()) <= $verrou) {
            throw ValidationException::withMessages([
                'date_mouvement' => 'Ce mois est clôturé : la date doit être après le '.date('d/m/Y', strtotime($verrou)).'.',
            ]);
        }

        return DB::transaction(function () use ($data, $user) {
            // La ligne reste verrouillée jusqu'à la fin de la transaction :
            // deux sorties simultanées ne peuvent pas rendre le stock négatif.
            $produit = Produit::lockForUpdate()->findOrFail($data['produit_id']);
            $stock = $produit->quantite_stock;
            $entree = $data['type'] === 'entree';

            if (! $entree && $data['quantite'] > $stock) {
                throw ValidationException::withMessages([
                    'quantite' => "Stock insuffisant : {$stock} disponible(s).",
                ]);
            }

            $prix = $entree ? $this->prixEntree($data, $produit) : $produit->cout_moyen;
            $nouveauStock = $entree ? $stock + $data['quantite'] : $stock - $data['quantite'];

            // Une vente garde son prix réel : c'est lui qui donne le chiffre d'affaires et la marge.
            $prixVente = ! $entree && $data['motif'] === 'vente' ? (float) ($data['prix_vente'] ?? $produit->prix_vente) : null;

            $mouvement = MouvementStock::create([
                ...$data, 'prix_unitaire' => $prix, 'prix_vente' => $prixVente, 'user_id' => $user->id,
            ]);

            // Une entrée déplace le coût moyen vers son propre prix ; une sortie ne le change pas.
            if ($entree) {
                $produit->cout_moyen = round(
                    ($stock * $produit->cout_moyen + $data['quantite'] * $prix) / $nouveauStock, 4
                );
            }
            $produit->quantite_stock = $nouveauStock;
            $produit->save();

            if ($stock > 0 && $nouveauStock === 0) {
                $this->alerte->ajouter($produit->id);
            }

            return $mouvement;
        });
    }

    /** Une correction remet en stock au coût moyen ; une livraison arrive à son prix, par défaut celui de la fiche. */
    private function prixEntree(array $data, Produit $produit): float
    {
        if (str_starts_with($data['motif'], 'correction')) {
            return $produit->cout_moyen;
        }

        return (float) ($data['prix_unitaire'] ?? $produit->prix_achat);
    }

    /** BF-08 : le stock initial est enregistré comme un mouvement d'entrée. */
    public function creerProduit(array $data, int $stockInitial, User $user): Produit
    {
        return DB::transaction(function () use ($data, $stockInitial, $user) {
            $produit = Produit::create($data);

            if ($stockInitial > 0) {
                $this->enregistrer([
                    'produit_id' => $produit->id,
                    'type' => 'entree',
                    'quantite' => $stockInitial,
                    'motif' => 'stock initial',
                    'date_mouvement' => today()->toDateString(),
                ], $user);
            }

            return $produit->refresh();
        });
    }
}
