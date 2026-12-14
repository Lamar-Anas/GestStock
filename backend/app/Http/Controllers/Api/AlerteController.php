<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProduitResource;
use App\Models\Produit;

class AlerteController extends Controller
{
    /** Ruptures d'abord, puis stocks faibles. */
    public function index()
    {
        return ProduitResource::collection(
            Produit::with('categorie')->enAlerte()
                ->orderByRaw('CASE WHEN quantite_stock = 0 THEN 0 ELSE 1 END')
                ->orderBy('nom')->get()
        );
    }
}
