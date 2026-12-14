<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CommandeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reference' => $this->reference(),
            'statut' => $this->statut,
            'date_commande' => $this->date_commande,
            'date_reception' => $this->date_reception,
            'utilisateur' => $this->user->name,
            'fournisseur' => new FournisseurResource($this->fournisseur),
            'total' => round($this->lignes->sum(fn ($l) => $l->quantite * $l->prix_unitaire), 2),
            'lignes' => $this->lignes->map(fn ($l) => [
                'id' => $l->id,
                'sku' => $l->produit->sku,
                'nom' => $l->produit->nom,
                'unite' => $l->produit->unite,
                'quantite' => $l->quantite,
                'prix_unitaire' => $l->prix_unitaire,
                'quantite_recue' => $l->quantite_recue,
            ]),
        ];
    }
}
