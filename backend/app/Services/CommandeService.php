<?php

namespace App\Services;

use App\Models\Commande;
use App\Models\CommandeLigne;
use App\Models\MouvementStock;
use App\Models\Produit;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CommandeService
{
    public function __construct(private StockService $stock) {}

    /** Produits sous leur seuil et pas encore commandés, avec le dernier fournisseur et une quantité conseillée. */
    public function propositions(): Collection
    {
        $produits = Produit::enAlerte()->whereNotIn('id', $this->dejaCommandes())
            ->orderBy('quantite_stock')->orderBy('nom')->get();
        $derniers = MouvementStock::whereIn('id', MouvementStock::selectRaw('MAX(id)')
            ->whereNotNull('fournisseur_id')->whereIn('produit_id', $produits->modelKeys())->groupBy('produit_id'))
            ->pluck('fournisseur_id', 'produit_id');

        return $produits->map(fn ($p) => [
            'produit_id' => $p->id,
            'sku' => $p->sku,
            'nom' => $p->nom,
            'unite' => $p->unite,
            'quantite_stock' => $p->quantite_stock,
            'seuil_alerte' => $p->seuil_alerte,
            'fournisseur_id' => $derniers[$p->id] ?? null,
            // De quoi remonter à deux fois le seuil.
            'quantite' => max(1, 2 * $p->seuil_alerte - $p->quantite_stock),
            'prix_unitaire' => $p->prix_achat,
        ]);
    }

    /** Crée une commande par fournisseur. */
    public function creer(array $lignes, User $user): Collection
    {
        return DB::transaction(function () use ($lignes, $user) {
            // Verrouille les produits : deux administrateurs ne commandent pas la même chose en même temps.
            $ids = collect($lignes)->pluck('produit_id');
            $produits = Produit::whereKey($ids)->orderBy('id')->lockForUpdate()->get();
            $doubles = $produits->whereIn('id', $this->dejaCommandes()->pluck('produit_id'));
            if ($doubles->isNotEmpty()) {
                throw ValidationException::withMessages([
                    'lignes' => 'Déjà dans une commande en cours : '.$doubles->pluck('nom')->join(', ').'.',
                ]);
            }

            return collect($lignes)->groupBy('fournisseur_id')->map(function ($groupe, $fournisseurId) use ($user) {
                $commande = Commande::create([
                    'fournisseur_id' => $fournisseurId, 'user_id' => $user->id, 'date_commande' => today()->toDateString(),
                ]);
                $commande->lignes()->createMany($groupe->all());

                return $commande;
            })->values();
        });
    }

    /** Réception : chaque ligne reçue devient une entrée de stock au prix de la commande. */
    public function recevoir(Commande $commande, array $recues, ?string $bon, User $user): void
    {
        DB::transaction(function () use ($commande, $recues, $bon, $user) {
            $commande = $this->verrouiller($commande);
            $recues = collect($recues)->pluck('quantite_recue', 'id');

            foreach ($commande->lignes()->orderBy('produit_id')->get() as $ligne) {
                $quantite = (int) ($recues[$ligne->id] ?? 0);
                $ligne->update(['quantite_recue' => $quantite]);
                if ($quantite > 0) {
                    $this->stock->enregistrer([
                        'produit_id' => $ligne->produit_id,
                        'fournisseur_id' => $commande->fournisseur_id,
                        'type' => 'entree',
                        'quantite' => $quantite,
                        'prix_unitaire' => $ligne->prix_unitaire,
                        'motif' => 'approvisionnement',
                        'reference_bon' => $bon ?: $commande->reference(),
                        'date_mouvement' => today()->toDateString(),
                    ], $user);
                }
            }
            if ($commande->lignes()->where('quantite_recue', '>', 0)->doesntExist()) {
                throw ValidationException::withMessages(['lignes' => 'Indiquez au moins une quantité reçue.']);
            }

            $commande->update(['statut' => 'recue', 'date_reception' => today()->toDateString()]);
        });
    }

    public function annuler(Commande $commande): void
    {
        DB::transaction(fn () => $this->verrouiller($commande)->update(['statut' => 'annulee']));
    }

    private function verrouiller(Commande $commande): Commande
    {
        $commande = Commande::lockForUpdate()->findOrFail($commande->id);
        if ($commande->statut !== 'en_cours') {
            throw ValidationException::withMessages(['statut' => 'Cette commande est déjà reçue ou annulée.']);
        }

        return $commande;
    }

    private function dejaCommandes()
    {
        return CommandeLigne::whereHas('commande', fn ($q) => $q->where('statut', 'en_cours'))->select('produit_id');
    }
}
