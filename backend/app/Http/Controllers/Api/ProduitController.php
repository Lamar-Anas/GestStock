<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProduitRequest;
use App\Http\Resources\ProduitResource;
use App\Models\CommandeLigne;
use App\Models\Fournisseur;
use App\Models\MouvementStock;
use App\Models\Produit;
use App\Services\StockService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;

class ProduitController extends Controller
{
    private function filtrer(Request $request): Builder
    {
        $filtres = $request->validate([
            'search' => ['nullable', 'string', 'max:150'],
            'categorie_id' => ['nullable', 'integer'],
            'etat' => ['nullable', 'in:normal,faible,rupture'],
            'fournisseur_id' => ['nullable', 'integer'],
        ]);

        $query = Produit::with('categorie')->orderBy('nom');
        $this->rechercher($query, $filtres['search'] ?? null, ['nom', 'sku']);
        $query->when($filtres['categorie_id'] ?? null, fn ($q, $id) => $q->where('categorie_id', $id));
        $query->when($filtres['etat'] ?? null, fn ($q, $etat) => $q->etat($etat));

        // Produits déjà livrés par ce fournisseur
        $query->when($filtres['fournisseur_id'] ?? null, fn ($q, $id) => $q->whereHas(
            'mouvements', fn ($m) => $m->where('fournisseur_id', $id)
        ));

        return $query->orderBy('id');
    }

    public function index(Request $request)
    {
        // Dernier fournisseur qui a livré chaque produit, en une seule requête (affiché sur les cartes).
        $query = $this->filtrer($request)->addSelect(['dernier_fournisseur' => Fournisseur::select('nom')
            ->where('fournisseurs.id', MouvementStock::select('fournisseur_id')->whereColumn('produit_id', 'produits.id')
                ->whereNotNull('fournisseur_id')->latest('id')->limit(1))]);

        return ProduitResource::collection($this->lister($query, $request))->additional(['stats' => [
            'total' => Produit::count(),
            'normal' => Produit::query()->etat('normal')->count(),
            'faible' => Produit::query()->etat('faible')->count(),
            'rupture' => Produit::query()->etat('rupture')->count(),
        ]]);
    }

    /** Export CSV de l'état du stock, avec les mêmes filtres que la liste. */
    public function export(Request $request)
    {
        return $this->csv('produits', [
            'Référence', 'Produit', 'Catégorie', 'Unité', "Prix d'achat", 'Prix de vente', 'Coût moyen',
            'Stock', "Seuil d'alerte", 'État', 'Valeur du stock',
        ], $this->filtrer($request)->lazy()->map(fn ($p) => [
            $p->sku, $p->nom, $p->categorie->nom, $p->unite, $p->prix_achat, $p->prix_vente, $p->cout_moyen,
            $p->quantite_stock, $p->seuil_alerte, $p->etat(), $p->valeur(),
        ]));
    }

    public function show(Produit $produit)
    {
        return new ProduitResource($produit->load('categorie'));
    }

    public function store(ProduitRequest $request, StockService $stock)
    {
        $data = $request->validated();
        $produit = $stock->creerProduit(
            Arr::except($data, 'stock_initial'),
            (int) ($data['stock_initial'] ?? 0),
            $request->user(),
        );

        return (new ProduitResource($produit->load('categorie')))->response()->setStatusCode(201);
    }

    public function update(ProduitRequest $request, Produit $produit)
    {
        $produit->update($request->validated());

        return new ProduitResource($produit->load('categorie'));
    }

    public function destroy(Produit $produit)
    {
        // RG-09
        if ($produit->mouvements()->exists()) {
            return response()->json(['message' => 'Ce produit est lié à des mouvements : suppression impossible.'], 422);
        }
        if (CommandeLigne::where('produit_id', $produit->id)->exists()) {
            return response()->json(['message' => 'Ce produit figure dans une commande : suppression impossible.'], 422);
        }
        $produit->delete();

        return ['message' => 'Produit supprimé.'];
    }
}
