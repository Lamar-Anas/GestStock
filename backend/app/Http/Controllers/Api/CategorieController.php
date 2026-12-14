<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CategorieRequest;
use App\Http\Resources\CategorieResource;
use App\Models\Categorie;
use Illuminate\Http\Request;

class CategorieController extends Controller
{
    public function index(Request $request)
    {
        $query = Categorie::withCount('produits')->orderBy('nom');
        $this->rechercher($query, $request->query('search'), ['nom']);

        return CategorieResource::collection($this->lister($query, $request));
    }

    public function show(Categorie $categorie)
    {
        return new CategorieResource($categorie->loadCount('produits'));
    }

    public function store(CategorieRequest $request)
    {
        return new CategorieResource(Categorie::create($request->validated()));
    }

    public function update(CategorieRequest $request, Categorie $categorie)
    {
        $categorie->update($request->validated());

        return new CategorieResource($categorie);
    }

    public function destroy(Categorie $categorie)
    {
        // RG-10
        if ($categorie->produits()->exists()) {
            return response()->json(['message' => 'Cette catégorie contient des produits : suppression impossible.'], 422);
        }
        $categorie->delete();

        return ['message' => 'Catégorie supprimée.'];
    }
}
