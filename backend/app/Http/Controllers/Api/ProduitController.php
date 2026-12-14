<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProduitRequest;
use App\Http\Resources\ProduitResource;
use App\Models\Produit;
use App\Services\StockService;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;

class ProduitController extends Controller
{
    public function index(Request $request)
    {
        $filtres = $request->validate([
            'search' => ['nullable', 'string', 'max:150'],
            'categorie_id' => ['nullable', 'integer'],
            'etat' => ['nullable', 'in:normal,faible,rupture'],
        ]);

        $query = Produit::with('categorie')->orderBy('nom');
        $this->rechercher($query, $filtres['search'] ?? null, ['nom', 'sku']);
        $query->when($filtres['categorie_id'] ?? null, fn ($q, $id) => $q->where('categorie_id', $id));
        $query->when($filtres['etat'] ?? null, fn ($q, $etat) => $q->etat($etat));

        return ProduitResource::collection($this->lister($query, $request));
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
        $produit->delete();

        return ['message' => 'Produit supprimé.'];
    }
}
