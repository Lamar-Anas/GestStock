<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class FournisseurRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'nom' => ['required', 'string', 'max:150'],
            'contact' => ['nullable', 'string', 'max:100'],
            'telephone' => ['required', 'string', 'regex:/^\+?[0-9][0-9 .\-]{7,18}$/'],
            'email' => ['nullable', 'email', 'max:150'],
            'adresse' => ['nullable', 'string', 'max:255'],
            'ville' => ['nullable', 'string', 'max:100'],
        ];
    }
}
