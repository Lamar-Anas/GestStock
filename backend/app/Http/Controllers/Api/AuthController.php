<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::firstWhere('email', $data['email']);

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            return response()->json(['message' => 'Adresse e-mail ou mot de passe incorrect.'], 401);
        }

        if (! $user->actif) {
            return response()->json(['message' => "Ce compte est désactivé. Contactez l'administrateur."], 401);
        }

        $user->forceFill(['derniere_connexion' => now()])->save();

        return [
            'token' => $user->createToken('gesstock')->plainTextToken,
            'user' => new UserResource($user),
        ];
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return ['message' => 'Déconnexion réussie.'];
    }

    public function me(Request $request)
    {
        return new UserResource($request->user());
    }
}
