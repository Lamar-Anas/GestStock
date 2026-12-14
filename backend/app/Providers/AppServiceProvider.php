<?php

namespace App\Providers;

use App\Services\AlerteRupture;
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
        //
    }
}
