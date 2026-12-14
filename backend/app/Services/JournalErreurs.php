<?php

namespace App\Services;

use App\Models\Erreur;
use Illuminate\Database\QueryException;
use Illuminate\Support\Str;
use Throwable;

/** Suivi des erreurs : les répétitions d'une même erreur sont regroupées sur une seule ligne. */
class JournalErreurs
{
    public function noterException(Throwable $e): void
    {
        try {
            $fichier = Str::after($e->getFile(), base_path().DIRECTORY_SEPARATOR);
            $this->noter([
                'source' => 'api',
                'type' => class_basename($e),
                // QueryException ajoute les valeurs de la requête à son message : on garde celui de la base.
                'message' => ($e instanceof QueryException ? $e->getPrevious() ?? $e : $e)->getMessage(),
                'emplacement' => str_replace('\\', '/', $fichier).':'.$e->getLine(),
                'page' => app()->runningInConsole() && ! app()->runningUnitTests() ? 'console' : request()->method().' /'.request()->path(),
            ]);
        } catch (Throwable) {
            // Base indisponible : l'erreur reste dans storage/logs/laravel.log.
        }
    }

    public function noter(array $erreur): void
    {
        $erreur['message'] = Str::limit($erreur['message'], 1000);
        $empreinte = hash('sha256', implode('|', [
            $erreur['source'], $erreur['type'], $erreur['emplacement'] ?? $erreur['message'],
        ]));

        $ligne = Erreur::firstOrNew(['empreinte' => $empreinte]);
        $ligne->fill([
            ...$erreur,
            'user_id' => auth('sanctum')->id(),
            'occurrences' => $ligne->occurrences + 1,
            'resolue' => false, // une erreur résolue qui revient se rouvre
            'derniere_fois' => now(),
        ])->save();
    }
}
