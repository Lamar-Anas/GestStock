<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\Journal;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;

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

    /** Mot de passe oublié : même réponse que l'adresse existe ou non, pour ne pas révéler les comptes. */
    public function oubli(Request $request)
    {
        $email = $request->validate(['email' => ['required', 'email', 'max:150']])['email'];

        try {
            // Un compte désactivé ne reçoit rien. Une seule demande par minute et par compte.
            Password::sendResetLink(['email' => $email, 'actif' => true]);
        } catch (\Throwable $e) {
            report($e); // serveur d'e-mail injoignable : visible dans la page Erreurs
        }

        return ['message' => 'Si un compte actif utilise cette adresse, un e-mail vient de lui être envoyé. Le lien est valable '
            .config('auth.passwords.users.expire').' minutes.'];
    }

    public function reinitialiser(Request $request)
    {
        $data = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
            'password' => ['required', 'string', 'min:8', 'max:72', 'confirmed'],
        ], ['password.confirmed' => 'Les deux mots de passe ne sont pas identiques.']);

        $statut = Password::reset([...$data, 'password_confirmation' => $data['password'], 'actif' => true], function (User $user, string $password) {
            $user->forceFill(['password' => $password])->save();
            $user->tokens()->delete(); // les sessions ouvertes ailleurs sont fermées
            Journal::noter('reinitialisation', $user, null, $user);
        });

        if ($statut !== Password::PASSWORD_RESET) {
            return response()->json([
                'message' => "Ce lien n'est plus valable : il a expiré ou a déjà servi. Demandez un nouvel e-mail.",
                'errors' => ['token' => ['Lien expiré ou déjà utilisé.']],
            ], 422);
        }

        return ['message' => 'Votre mot de passe a été changé. Vous pouvez vous connecter.'];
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
