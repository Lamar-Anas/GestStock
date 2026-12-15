<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\Comptabilite;
use Illuminate\Http\Request;

class ComptabiliteController extends Controller
{
    private function periode(Request $request): array
    {
        $data = $request->validate([
            'date_debut' => ['nullable', 'date_format:Y-m-d'],
            'date_fin' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:date_debut'],
        ], ['date_fin.after_or_equal' => 'La fin doit être après le début.']);

        return [
            $data['date_debut'] ?? today()->startOfYear()->toDateString(),
            min($data['date_fin'] ?? today()->toDateString(), today()->toDateString()),
        ];
    }

    public function index(Request $request, Comptabilite $comptabilite)
    {
        return $comptabilite->rapport(...$this->periode($request));
    }

    public function export(Request $request, Comptabilite $comptabilite)
    {
        [$debut, $fin] = $this->periode($request);

        return $this->csv("comptabilite-$debut-au-$fin", [
            'Référence', 'Produit', 'Classe ABC', 'Stock fin de période', 'Unité', 'Coût moyen', 'Valeur du stock',
            'Quantité vendue', "Chiffre d'affaires", 'Marge', 'Taux de marge (%)', 'Valeur consommée', 'Dernière sortie',
        ], $comptabilite->rapport($debut, $fin)['produits']->map(fn ($p) => [
            $p['sku'], $p['nom'], $p['classe'], $p['quantite'], $p['unite'], (float) $p['cout_moyen'], (float) $p['valeur'],
            $p['quantite_vendue'], (float) $p['chiffre_affaires'], (float) $p['marge'], $p['taux_marge'],
            (float) $p['consommation'], $p['derniere_sortie'],
        ]));
    }
}
