<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Inventaire;
use App\Services\InventaireService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InventaireController extends Controller
{
    public function index(Request $request)
    {
        $query = Inventaire::with('user')->withCount([
            'lignes',
            'lignes as ecarts_count' => fn ($q) => $q->whereColumn('stock_attendu', '!=', 'quantite_comptee'),
        ])->latest('id');

        return JsonResource::collection($query->paginate(10)->through(fn ($i) => [
            'id' => $i->id,
            'date' => $i->created_at->toIso8601String(),
            'note' => $i->note,
            'utilisateur' => $i->user->name,
            'lignes_count' => $i->lignes_count,
            'ecarts_count' => $i->ecarts_count,
        ]));
    }

    public function show(Inventaire $inventaire)
    {
        return ['data' => $inventaire->lignes()->with('produit')->get()->map(fn ($l) => [
            'id' => $l->id,
            'sku' => $l->produit->sku,
            'nom' => $l->produit->nom,
            'unite' => $l->produit->unite,
            'stock_attendu' => $l->stock_attendu,
            'quantite_comptee' => $l->quantite_comptee,
        ])];
    }

    public function store(Request $request, InventaireService $service)
    {
        $data = $request->validate([
            'note' => ['nullable', 'string', 'max:200'],
            'lignes' => ['required', 'array', 'min:1', 'max:5000'],
            'lignes.*.produit_id' => ['required', 'integer', 'distinct'],
            'lignes.*.stock_attendu' => ['required', 'integer', 'min:0'],
            'lignes.*.quantite_comptee' => ['required', 'integer', 'min:0', 'max:1000000'],
        ]);
        $inventaire = $service->valider($data['lignes'], $data['note'] ?? null, $request->user());

        return response()->json(['data' => ['id' => $inventaire->id]], 201);
    }
}
