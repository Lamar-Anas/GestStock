<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProduitResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'sku' => $this->sku,
            'nom' => $this->nom,
            'image_url' => $this->imageUrl(),
            'description' => $this->description,
            'categorie_id' => $this->categorie_id,
            'categorie' => $this->whenLoaded('categorie', fn () => $this->categorie->nom),
            'unite' => $this->unite,
            'prix_achat' => $this->prix_achat,
            'prix_vente' => $this->prix_vente,
            'cout_moyen' => round($this->cout_moyen, 2),
            'valeur' => $this->valeur(),
            'quantite_stock' => $this->quantite_stock,
            'seuil_alerte' => $this->seuil_alerte,
            'etat' => $this->etat(),
            'fournisseur' => $this->whenHas('dernier_fournisseur'),
        ];
    }
}
