<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\MouvementResource;
use App\Models\Fournisseur;
use App\Models\MouvementStock;
use App\Models\Produit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $jours = (int) ($request->validate(['jours' => ['nullable', 'in:7,30']])['jours'] ?? 7);
        $ruptures = Produit::query()->etat('rupture')->count();
        $faibles = Produit::query()->etat('faible')->count();

        return [
            'produits' => Produit::count(),
            'fournisseurs' => Fournisseur::count(),
            // RG-12
            'valeur_stock' => round((float) Produit::sum(DB::raw('quantite_stock * prix_achat')), 2),
            'alertes' => ['rupture' => $ruptures, 'faible' => $faibles, 'total' => $ruptures + $faibles],
            'derniers_mouvements' => MouvementResource::collection(
                MouvementStock::with(['produit', 'fournisseur', 'user'])->recents()->limit(5)->get()
            ),
            'graphique' => $this->graphique($jours),
        ];
    }

    /** Total des entrées et sorties par jour, jours sans mouvement compris. */
    private function graphique(int $jours): array
    {
        $debut = today()->subDays($jours - 1);
        $totaux = MouvementStock::where('date_mouvement', '>=', $debut->toDateString())
            ->selectRaw('date_mouvement, type, SUM(quantite) as total')
            ->groupBy('date_mouvement', 'type')
            ->get()
            ->keyBy(fn ($ligne) => $ligne->date_mouvement.$ligne->type);

        return collect(range(0, $jours - 1))->map(function ($i) use ($debut, $totaux) {
            $date = $debut->copy()->addDays($i)->toDateString();

            return [
                'date' => $date,
                'entrees' => (int) ($totaux[$date.'entree']->total ?? 0),
                'sorties' => (int) ($totaux[$date.'sortie']->total ?? 0),
            ];
        })->all();
    }
}
