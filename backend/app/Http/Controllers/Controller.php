<?php

namespace App\Http\Controllers;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Http\Request;

abstract class Controller
{
    /** Liste paginée, ou complète avec ?tous=1 pour remplir les listes déroulantes. */
    protected function lister(Builder|Relation $query, Request $request)
    {
        if ($request->boolean('tous')) {
            return $query->get();
        }

        $parPage = min(max($request->integer('per_page', 10), 1), 100);

        return $query->paginate($parPage)->withQueryString();
    }

    /** Recherche partielle sur plusieurs colonnes. */
    protected function rechercher(Builder $query, ?string $texte, array $colonnes): void
    {
        if (blank($texte)) {
            return;
        }

        $motif = '%'.addcslashes(trim($texte), '%_\\').'%';
        $query->where(function ($q) use ($colonnes, $motif) {
            foreach ($colonnes as $colonne) {
                $q->orWhere($colonne, 'like', $motif);
            }
        });
    }
}
