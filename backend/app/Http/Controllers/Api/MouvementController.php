<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\MouvementRequest;
use App\Http\Resources\MouvementResource;
use App\Models\MouvementStock;
use App\Services\StockService;
use Illuminate\Http\Request;

class MouvementController extends Controller
{
    public function index(Request $request)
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

        return MouvementResource::collection($this->lister($query, $request));
    }

    public function store(MouvementRequest $request, StockService $stock)
    {
        $mouvement = $stock->enregistrer($request->donnees(), $request->user());

        return new MouvementResource($mouvement->load(['produit', 'fournisseur', 'user']));
    }
}
