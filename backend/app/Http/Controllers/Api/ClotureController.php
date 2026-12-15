<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Cloture;
use App\Services\Comptabilite;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class ClotureController extends Controller
{
    private function resume(Cloture $c, bool $detail = false): array
    {
        return [
            'id' => $c->id,
            'mois' => $c->mois->format('Y-m'),
            'libelle' => $c->libelle(),
            'date_fin' => $c->date_fin->toDateString(),
            'valeur_stock' => $c->valeur_stock,
            'resume' => $c->resume,
            'utilisateur' => $c->user->name,
            'cloture_le' => $c->created_at->toIso8601String(),
            ...($detail ? ['lignes' => $c->lignes] : []),
        ];
    }

    public function index()
    {
        $clotures = Cloture::with('user')->orderByDesc('mois')->get();
        $derniere = $clotures->first();
        $prochain = $derniere ? $derniere->mois->addMonth() : null;
        $courant = today()->startOfMonth();

        return [
            'data' => $clotures->map(fn ($c) => $this->resume($c)),
            // Le prochain mois à clôturer : celui qui suit la dernière clôture, ou le mois précédent.
            'prochain' => ($prochain ?? $courant->copy()->subMonth())->lt($courant)
                ? ($prochain ?? $courant->copy()->subMonth())->format('Y-m') : null,
        ];
    }

    public function show(Cloture $cloture)
    {
        return ['data' => $this->resume($cloture->load('user'), true)];
    }

    public function store(Request $request, Comptabilite $comptabilite)
    {
        $mois = $request->validate(['mois' => ['required', 'date_format:Y-m']])['mois'];
        $debut = CarbonImmutable::createFromFormat('!Y-m', $mois);
        $fin = $debut->endOfMonth()->toDateString();

        if ($debut->gte(today()->startOfMonth())) {
            throw ValidationException::withMessages(['mois' => 'Seul un mois terminé peut être clôturé.']);
        }
        $derniere = Cloture::orderByDesc('mois')->first();
        if ($derniere && $debut->lte($derniere->mois)) {
            throw ValidationException::withMessages(['mois' => 'Ce mois est déjà clôturé.']);
        }

        $rapport = $comptabilite->rapport($debut->toDateString(), $fin);
        $lignes = $comptabilite->stockAu($fin)->where('quantite', '!=', 0)->values();

        $cloture = Cloture::create([
            'mois' => $debut->toDateString(),
            'date_fin' => $fin,
            'valeur_stock' => round($lignes->sum('valeur'), 2),
            'resume' => collect($rapport['indicateurs'])->only([
                'achats', 'chiffre_affaires', 'cout_ventes', 'marge', 'taux_marge', 'pertes', 'ecarts_inventaire',
            ]),
            'lignes' => $lignes->map(fn ($l) => collect($l)->except('categorie_id')),
            'user_id' => $request->user()->id,
        ]);

        return response()->json(['data' => $this->resume($cloture->load('user'))], 201);
    }

    /** Rouvrir : seulement le dernier mois clôturé, par un administrateur. */
    public function destroy(Cloture $cloture)
    {
        if ($cloture->id !== Cloture::orderByDesc('mois')->value('id')) {
            throw ValidationException::withMessages(['mois' => 'Seul le dernier mois clôturé peut être rouvert.']);
        }
        $cloture->delete();

        return response()->noContent();
    }
}
