<?php

namespace Database\Factories;

use App\Models\Categorie;
use Illuminate\Database\Eloquent\Factories\Factory;

class ProduitFactory extends Factory
{
    public function definition(): array
    {
        return [
            'categorie_id' => Categorie::factory(),
            'sku' => fake()->unique()->bothify('TEST-####'),
            'nom' => fake()->words(3, true),
            'prix_achat' => 10,
            'prix_vente' => 15,
            'seuil_alerte' => 10,
        ];
    }
}
