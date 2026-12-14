<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CommandeResource;
use App\Models\Commande;
use App\Services\CommandeService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CommandeController extends Controller
{
    public function __construct(private CommandeService $service) {}

    public function index(Request $request)
    {
        $filtres = $request->validate(['statut' => ['nullable', 'in:en_cours,recue,annulee']]);
        $query = Commande::with(['fournisseur', 'user', 'lignes.produit'])->latest('id');
        $query->when($filtres['statut'] ?? null, fn ($q, $statut) => $q->where('statut', $statut));

        return CommandeResource::collection($this->lister($query, $request));
    }

    public function propositions()
    {
        return ['data' => $this->service->propositions()];
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'lignes' => ['required', 'array', 'min:1', 'max:500'],
            'lignes.*.produit_id' => ['required', 'integer', 'distinct', 'exists:produits,id'],
            'lignes.*.fournisseur_id' => ['required', 'integer', 'exists:fournisseurs,id'],
            'lignes.*.quantite' => ['required', 'integer', 'min:1', 'max:1000000'],
            'lignes.*.prix_unitaire' => ['required', 'numeric', 'min:0', 'max:99999999.99'],
        ], [
            'lignes.required' => 'Cochez au moins un produit.',
            'lignes.*.fournisseur_id.required' => 'Choisissez un fournisseur.',
        ], [
            'lignes.*.quantite' => 'quantité', 'lignes.*.prix_unitaire' => 'prix',
        ]);

        return response()->json(['data' => $this->service->creer($data['lignes'], $request->user())->map->reference()], 201);
    }

    public function reception(Request $request, Commande $commande)
    {
        $data = $request->validate([
            'reference_bon' => ['nullable', 'string', 'max:50'],
            'lignes' => ['required', 'array', 'min:1'],
            'lignes.*.id' => ['required', 'integer', 'distinct', Rule::exists('commande_lignes', 'id')->where('commande_id', $commande->id)],
            'lignes.*.quantite_recue' => ['required', 'integer', 'min:0', 'max:1000000'],
        ], [], ['lignes.*.quantite_recue' => 'quantité reçue']);
        $this->service->recevoir($commande, $data['lignes'], $data['reference_bon'] ?? null, $request->user());

        return ['message' => "{$commande->reference()} reçue."];
    }

    public function annulation(Commande $commande)
    {
        $this->service->annuler($commande);

        return ['message' => "{$commande->reference()} annulée."];
    }
}
