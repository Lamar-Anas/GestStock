<?php

namespace App\Providers;

use App\Mail\ReinitialisationMotDePasse;
use App\Services\AlerteRupture;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // Une seule instance par requête, pour regrouper les ruptures dans un même e-mail.
        $this->app->scoped(AlerteRupture::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Le lien ouvre l'interface React, qui envoie ensuite le jeton à l'API.
        ResetPassword::toMailUsing(function ($user, string $token) {
            $lien = config('cors.allowed_origins')[0].'/reinitialisation?'.http_build_query(['token' => $token, 'email' => $user->email]);

            return (new ReinitialisationMotDePasse($user->name, $lien, (int) config('auth.passwords.users.expire')))->to($user->email);
        });
    }
}
