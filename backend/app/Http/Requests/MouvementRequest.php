<?php

namespace App\Http\Requests;

use App\Models\MouvementStock;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class MouvementRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->input('type') === 'entree' && ! $this->filled('motif')) {
            $this->merge(['motif' => 'approvisionnement']);
        }
    }

    public function rules(): array
    {
        $entree = $this->input('type') === 'entree';
        $correction = $this->input('motif') === 'correction';

        return [
            'type' => ['required', 'in:entree,sortie'],
            'produit_id' => ['required', 'integer', 'exists:produits,id'],
            'quantite' => ['required', 'integer', 'min:1', 'max:1000000'],
            'date_mouvement' => ['required', 'date_format:Y-m-d', 'before_or_equal:today'],
            'motif' => ['required', Rule::in($entree ? MouvementStock::MOTIFS_ENTREE : MouvementStock::MOTIFS_SORTIE)],
            // RG-06 : une correction est un mouvement inverse, qui doit être expliqué.
            'precision' => [Rule::requiredIf($correction), 'nullable', 'string', 'max:200'],
            // RG-04 : une correction n'est pas une livraison, donc sans fournisseur obligatoire.
            'fournisseur_id' => [
                Rule::requiredIf($entree && ! $correction),
                Rule::prohibitedIf(! $entree),
                'nullable', 'integer', 'exists:fournisseurs,id',
            ],
            'prix_unitaire' => [Rule::prohibitedIf(! $entree || $correction), 'nullable', 'numeric', 'min:0', 'max:99999999.99'],
            'prix_vente' => [Rule::prohibitedIf($entree || $this->input('motif') !== 'vente'), 'nullable', 'numeric', 'min:0', 'max:99999999.99'],
            'reference_bon' => [Rule::prohibitedIf(! $entree), 'nullable', 'string', 'max:50'],
        ];
    }

    public function messages(): array
    {
        return [
            'date_mouvement.before_or_equal' => 'La date ne peut pas être dans le futur.',
            'precision.required' => 'Expliquez la raison de la correction.',
        ];
    }

    /** Données prêtes pour StockService. */
    public function donnees(): array
    {
        $data = $this->safe()->except('precision');

        if ($this->filled('precision')) {
            $data['motif'] .= ' : '.$this->validated('precision');
        }

        return $data;
    }
}
