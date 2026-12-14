<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProduitRequest extends FormRequest
{
    public function rules(): array
    {
        $rules = [
            'categorie_id' => ['required', 'integer', 'exists:categories,id'],
            'sku' => ['required', 'string', 'max:50', Rule::unique('produits')->ignore($this->route('produit'))],
            'nom' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:1000'],
            'unite' => ['required', 'string', 'max:20'],
            'prix_achat' => ['required', 'numeric', 'min:0', 'max:99999999.99'],
            'prix_vente' => ['required', 'numeric', 'min:0', 'max:99999999.99'],
            'seuil_alerte' => ['required', 'integer', 'min:0', 'max:1000000'],
        ];

        // Le stock initial n'existe qu'à la création (BF-08, RG-05).
        if ($this->isMethod('POST')) {
            $rules['stock_initial'] = ['nullable', 'integer', 'min:0', 'max:1000000'];
        }

        return $rules;
    }
}
