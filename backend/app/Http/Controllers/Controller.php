<?php

namespace App\Http\Controllers;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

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

    /** Fichier CSV lisible par Excel en français : point-virgule, virgule décimale et marque UTF-8. */
    protected function csv(string $nom, array $entetes, iterable $lignes): StreamedResponse
    {
        return response()->streamDownload(function () use ($entetes, $lignes) {
            $sortie = fopen('php://output', 'w');
            fwrite($sortie, "\xEF\xBB\xBF");
            fputcsv($sortie, $entetes, ';', escape: '');
            foreach ($lignes as $ligne) {
                fputcsv($sortie, array_map($this->cellule(...), $ligne), ';', escape: '');
            }
            fclose($sortie);
        }, $nom.'-'.today()->toDateString().'.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function cellule(mixed $valeur): mixed
    {
        if (is_float($valeur)) {
            return str_replace('.', ',', (string) $valeur);
        }

        // Un texte qui commence par = + - ou @ serait exécuté comme une formule par Excel.
        return is_string($valeur) && preg_match('/^[=+\-@\t\r]/', $valeur) ? "'".$valeur : $valeur;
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
