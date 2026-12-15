<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CategorieResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nom' => $this->nom,
            'image_url' => $this->imageUrl(),
            'description' => $this->description,
            'created_at' => $this->created_at?->toIso8601String(),
            'produits_count' => $this->whenCounted('produits'),
        ];
    }
}
