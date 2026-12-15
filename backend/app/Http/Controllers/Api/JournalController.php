<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Journal;
use Illuminate\Http\Request;

class JournalController extends Controller
{
    public function index(Request $request)
    {
        $filtres = $request->validate([
            'cible' => ['nullable', 'in:produit,categorie,fournisseur,utilisateur,commande,cloture'],
            'user_id' => ['nullable', 'integer'],
        ]);

        $query = Journal::with('user:id,name')->latest('id');
        $query->when($filtres['cible'] ?? null, fn ($q, $v) => $q->where('cible', $v));
        $query->when($filtres['user_id'] ?? null, fn ($q, $v) => $q->where('user_id', $v));

        return $this->lister($query, $request);
    }
}
