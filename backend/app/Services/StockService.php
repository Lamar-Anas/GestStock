<?php

namespace App\Services;

use App\Models\MouvementStock;
use App\Models\Produit;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** Seul point de l'application qui modifie quantite_stock (RG-05). */
class StockService
{
    public function enregistrer(array $data, User $user): MouvementStock
    {
        return DB::transaction(function () use ($data, $user) {
            // La ligne reste verrouillée jusqu'à la fin de la transaction :
            // deux sorties simultanées ne peuvent pas rendre le stock négatif.
            $produit = Produit::lockForUpdate()->findOrFail($data['produit_id']);

            if ($data['type'] === 'sortie' && $data['quantite'] > $produit->quantite_stock) {
                throw ValidationException::withMessages([
                    'quantite' => "Stock insuffisant : {$produit->quantite_stock} disponible(s).",
                ]);
            }

            $mouvement = MouvementStock::create([...$data, 'user_id' => $user->id]);

            $data['type'] === 'entree'
                ? $produit->increment('quantite_stock', $data['quantite'])
                : $produit->decrement('quantite_stock', $data['quantite']);

            return $mouvement;
        });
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
