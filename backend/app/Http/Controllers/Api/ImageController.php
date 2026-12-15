<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Categorie;
use App\Models\Fournisseur;
use App\Models\Produit;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

/** Ajout, remplacement et retrait de l'image d'une fiche ; affichage des images. */
class ImageController extends Controller
{
    /** type d'URL => [modèle, dossier sur le disque] */
    public const FICHES = [
        'produits' => [Produit::class, 'produits'],
        'categories' => [Categorie::class, 'categories'],
        'fournisseurs' => [Fournisseur::class, 'fournisseurs'],
        'users' => [User::class, 'utilisateurs'],
    ];

    public function store(Request $request, string $type, int $id)
    {
        $request->validate(
            ['image' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:2048']],
            [
                'image.required' => 'Choisissez une image.',
                'image.mimes' => "L'image doit être au format JPG, PNG ou WebP.",
                'image.max' => "L'image ne doit pas dépasser 2 Mo.",
                'image.uploaded' => "L'image n'a pas pu être envoyée (2 Mo au plus).",
            ],
        );
        [$classe, $dossier] = self::FICHES[$type];
        $fiche = $classe::findOrFail($id);

        $ancienne = $fiche->image;
        $fiche->forceFill(['image' => $request->file('image')->store($dossier, 'public')])->save();
        if ($ancienne) {
            Storage::disk('public')->delete($ancienne);
        }

        return ['message' => 'Image enregistrée.', 'image_url' => $fiche->imageUrl()];
    }

    public function destroy(string $type, int $id)
    {
        $fiche = self::FICHES[$type][0]::findOrFail($id);
        if ($fiche->image) {
            Storage::disk('public')->delete($fiche->image);
            $fiche->forceFill(['image' => null])->save();
        }

        return ['message' => 'Image retirée.'];
    }

    public function show(string $chemin)
    {
        abort_unless(Storage::disk('public')->exists($chemin), 404);

        // Le nom du fichier change à chaque envoi : le navigateur peut le garder longtemps.
        return Storage::disk('public')->response($chemin, null, [
            'Cache-Control' => 'public, max-age=31536000, immutable',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
