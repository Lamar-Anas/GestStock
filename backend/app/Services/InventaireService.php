<?php

namespace App\Services;

use App\Models\Inventaire;
use App\Models\Produit;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class InventaireService
{
    public function __construct(private StockService $stock) {}

    /** Enregistre le comptage et crée une correction pour chaque écart. Tout passe, ou rien. */
    public function valider(array $lignes, ?string $note, User $user): Inventaire
    {
        return DB::transaction(function () use ($lignes, $note, $user) {
            // Verrou pris dans l'ordre des id, pour que deux inventaires ne se bloquent pas.
            $lignes = collect($lignes)->sortBy('produit_id')->keyBy('produit_id');
            $produits = Produit::whereKey($lignes->keys())->orderBy('id')->lockForUpdate()->get();
            if ($produits->count() !== $lignes->count()) {
                throw ValidationException::withMessages(['lignes' => "Un produit compté n'existe plus. Rechargez la page."]);
            }

            // Un mouvement fait pendant le comptage fausserait l'écart : il faut recompter.
            $changes = $produits->filter(fn ($p) => $p->quantite_stock !== (int) $lignes[$p->id]['stock_attendu']);
            if ($changes->isNotEmpty()) {
                throw ValidationException::withMessages($changes->mapWithKeys(fn ($p) => [
                    "produit_{$p->id}" => "Le stock a changé pendant le comptage : {$p->quantite_stock} maintenant. Recomptez.",
                ])->all());
            }

            $inventaire = Inventaire::create(['user_id' => $user->id, 'note' => $note]);
            foreach ($produits as $produit) {
                $attendu = $produit->quantite_stock;
                $compte = (int) $lignes[$produit->id]['quantite_comptee'];
                $inventaire->lignes()->create([
                    'produit_id' => $produit->id, 'stock_attendu' => $attendu, 'quantite_comptee' => $compte,
                ]);

                if ($compte !== $attendu) {
                    $this->stock->enregistrer([
                        'produit_id' => $produit->id,
                        'type' => $compte > $attendu ? 'entree' : 'sortie',
                        'quantite' => abs($compte - $attendu),
                        'motif' => "correction : inventaire n° {$inventaire->id} (attendu $attendu, compté $compte)",
                        'date_mouvement' => today()->toDateString(),
                    ], $user);
                }
            }

            return $inventaire;
        });
    }
}
