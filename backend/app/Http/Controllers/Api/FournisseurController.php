<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\FournisseurRequest;
use App\Http\Resources\FournisseurResource;
use App\Http\Resources\MouvementResource;
use App\Models\Fournisseur;
use Illuminate\Http\Request;

class FournisseurController extends Controller
{
    public function index(Request $request)
    {
        $query = Fournisseur::orderBy('nom');
        $this->rechercher($query, $request->query('search'), ['nom', 'contact', 'ville']);

        return FournisseurResource::collection($this->lister($query, $request));
    }

    public function show(Fournisseur $fournisseur)
    {
        return new FournisseurResource($fournisseur);
    }

    public function store(FournisseurRequest $request)
    {
        return new FournisseurResource(Fournisseur::create($request->validated()));
    }

    public function update(FournisseurRequest $request, Fournisseur $fournisseur)
    {
        $fournisseur->update($request->validated());

        return new FournisseurResource($fournisseur);
    }

    public function destroy(Fournisseur $fournisseur)
    {
        // RG-09
        if ($fournisseur->mouvements()->exists()) {
            return response()->json(['message' => 'Ce fournisseur est lié à des mouvements : suppression impossible.'], 422);
        }
        $fournisseur->delete();

        return ['message' => 'Fournisseur supprimé.'];
    }

    /** BF-11 : historique des approvisionnements */
    public function mouvements(Request $request, Fournisseur $fournisseur)
    {
        $query = $fournisseur->mouvements()->with(['produit', 'fournisseur', 'user'])->recents();

        return MouvementResource::collection($this->lister($query, $request));
    }
}
