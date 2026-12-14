<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Erreur;
use App\Services\JournalErreurs;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ErreurController extends Controller
{
    public function index(Request $request)
    {
        $resolue = $request->boolean('resolue');
        $query = Erreur::with('user:id,name')->where('resolue', $resolue)->latest('derniere_fois');

        return JsonResource::collection($this->lister($query, $request));
    }

    /** Erreurs JavaScript envoyées par l'interface. */
    public function store(Request $request, JournalErreurs $journal)
    {
        $data = $request->validate([
            'type' => ['required', 'string', 'max:150'],
            'message' => ['required', 'string', 'max:1000'],
            'emplacement' => ['nullable', 'string', 'max:255'],
            'page' => ['nullable', 'string', 'max:255'],
        ]);
        $journal->noter(['source' => 'interface', ...$data]);

        return response()->noContent();
    }

    public function update(Request $request, Erreur $erreur)
    {
        $erreur->update($request->validate(['resolue' => ['required', 'boolean']]));

        return new JsonResource($erreur);
    }
}
