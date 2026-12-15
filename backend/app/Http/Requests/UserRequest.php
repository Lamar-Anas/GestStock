<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UserRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:150', Rule::unique('users')->ignore($this->route('user'))],
            'password' => [$this->isMethod('POST') ? 'required' : 'nullable', 'string', 'min:8', 'max:72'],
            'role' => ['required', Rule::in(\App\Models\User::ROLES)],
            'actif' => ['required', 'boolean'],
        ];
    }

    /** Un administrateur ne peut pas se retirer l'accès : il reste toujours un admin actif. */
    public function after(): array
    {
        return [function (Validator $validator) {
            if (! $this->user()->is($this->route('user'))) {
                return;
            }
            if ($this->input('role') !== 'admin') {
                $validator->errors()->add('role', 'Vous ne pouvez pas retirer votre propre rôle.');
            }
            if (! $this->boolean('actif')) {
                $validator->errors()->add('actif', 'Vous ne pouvez pas désactiver votre propre compte.');
            }
        }];
    }
}
