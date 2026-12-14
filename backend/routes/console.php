<?php

use Illuminate\Support\Facades\Schedule;

// Actif avec « php artisan schedule:work » (service planificateur de Docker).
Schedule::command('sauvegarde')->dailyAt(config('app.heure_sauvegarde'));
