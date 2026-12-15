<?php

namespace App\Models\Concerns;

use App\Models\Journal;

/** Note automatiquement dans le journal la création, la modification et la suppression du modèle. */
trait Journalise
{
    protected static function bootJournalise(): void
    {
        static::created(fn ($modele) => Journal::noter('creation', $modele));
        static::deleted(fn ($modele) => Journal::noter('suppression', $modele));
        static::updated(function ($modele) {
            $ignores = [...$modele->nonJournalises(), 'created_at', 'updated_at', 'remember_token'];
            $changements = [];
            foreach (array_diff(array_keys($modele->getChanges()), $ignores) as $champ) {
                // Un mot de passe n'est jamais recopié, même chiffré.
                $changements[$champ] = match ($champ) {
                    'password' => ['avant' => null, 'apres' => null],
                    // Pour une image, seul compte le fait qu'il y en ait une.
                    'image' => ['avant' => (bool) $modele->getOriginal($champ), 'apres' => (bool) $modele->getAttribute($champ)],
                    default => ['avant' => $modele->getOriginal($champ), 'apres' => $modele->getAttribute($champ)],
                };
            }
            if ($changements) {
                Journal::noter('modification', $modele, $changements);
            }
        });
    }

    /** Champs qui changent souvent sans action d'un utilisateur sur la fiche. */
    public function nonJournalises(): array
    {
        return [];
    }
}
