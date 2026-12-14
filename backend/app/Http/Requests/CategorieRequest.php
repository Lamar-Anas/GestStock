<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CategorieRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'nom' => ['required', 'string', 'max:100', Rule::unique('categories')->ignore($this->route('categorie'))],
            'description' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
