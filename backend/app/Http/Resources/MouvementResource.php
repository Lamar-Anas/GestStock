<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MouvementResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'quantite' => $this->quantite,
            'prix_unitaire' => $this->prix_unitaire === null ? null : round($this->prix_unitaire, 2),
            'prix_vente' => $this->prix_vente,
            'motif' => $this->motif,
            'reference_bon' => $this->reference_bon,
            'date_mouvement' => $this->date_mouvement,
            'produit' => $this->whenLoaded('produit', fn () => [
                'id' => $this->produit->id,
                'sku' => $this->produit->sku,
                'nom' => $this->produit->nom,
                'unite' => $this->produit->unite,
            ]),
            'fournisseur' => $this->whenLoaded('fournisseur', fn () => $this->fournisseur?->nom),
            'utilisateur' => $this->whenLoaded('user', fn () => $this->user->name),
        ];
    }
}
