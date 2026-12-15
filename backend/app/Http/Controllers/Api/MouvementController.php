<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\MouvementRequest;
use App\Http\Resources\MouvementResource;
use App\Models\MouvementStock;
use App\Services\StockService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

class MouvementController extends Controller
{
    private function filtrer(Request $request): Builder
    {
        $filtres = $request->validate([
            'type' => ['nullable', 'in:entree,sortie'],
            'produit_id' => ['nullable', 'integer'],
            'fournisseur_id' => ['nullable', 'integer'],
            'date_debut' => ['nullable', 'date_format:Y-m-d'],
            'date_fin' => ['nullable', 'date_format:Y-m-d'],
        ]);

        $query = MouvementStock::with(['produit', 'fournisseur', 'user'])->recents();
        foreach (['type', 'produit_id', 'fournisseur_id'] as $champ) {
            $query->when($filtres[$champ] ?? null, fn ($q, $valeur) => $q->where($champ, $valeur));
        }
        $query->when($filtres['date_debut'] ?? null, fn ($q, $date) => $q->where('date_mouvement', '>=', $date));
        $query->when($filtres['date_fin'] ?? null, fn ($q, $date) => $q->where('date_mouvement', '<=', $date));

        return $query;
    }

    public function index(Request $request)
    {
        $aujourdhui = MouvementStock::where('date_mouvement', today()->toDateString());

        return MouvementResource::collection($this->lister($this->filtrer($request), $request))->additional(['aujourdhui' => [
            'entrees' => (int) (clone $aujourdhui)->where('type', 'entree')->sum('quantite'),
            'sorties' => (int) (clone $aujourdhui)->where('type', 'sortie')->sum('quantite'),
        ]]);
    }

    /** Export CSV de l'historique, avec les mêmes filtres que la liste. */
    public function export(Request $request)
    {
        return $this->csv('mouvements', [
            'N°', 'Date', 'Type', 'Référence', 'Produit', 'Quantité', 'Unité', 'Coût unitaire', 'Prix de vente',
            'Motif', 'Fournisseur', 'Bon', 'Saisi par',
        ], $this->filtrer($request)->lazy()->map(fn ($m) => [
            $m->id, $m->date_mouvement, $m->type, $m->produit->sku, $m->produit->nom, $m->quantite, $m->produit->unite,
            $m->prix_unitaire, $m->prix_vente, $m->motif, $m->fournisseur?->nom, $m->reference_bon, $m->user->name,
        ]));
    }

    public function store(MouvementRequest $request, StockService $stock)
    {
        $mouvement = $stock->enregistrer($request->donnees(), $request->user());

        return new MouvementResource($mouvement->load(['produit', 'fournisseur', 'user']));
    }
}
