<?php

use App\Http\Controllers\Api\AlerteController;
use App\Http\Controllers\Api\AssistantController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategorieController;
use App\Http\Controllers\Api\ClotureController;
use App\Http\Controllers\Api\CommandeController;
use App\Http\Controllers\Api\ComptabiliteController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\ErreurController;
use App\Http\Controllers\Api\FournisseurController;
use App\Http\Controllers\Api\ImageController;
use App\Http\Controllers\Api\InventaireController;
use App\Http\Controllers\Api\JournalController;
use App\Http\Controllers\Api\MouvementController;
use App\Http\Controllers\Api\ProduitController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

// Chaque route a son propre compteur : des connexions ratées ne bloquent pas « mot de passe oublié ».
Route::post('login', [AuthController::class, 'login'])->middleware('throttle:10,1,connexion');
Route::post('mot-de-passe/oubli', [AuthController::class, 'oubli'])->middleware('throttle:5,1,oubli');
Route::post('mot-de-passe/reinitialisation', [AuthController::class, 'reinitialiser'])->middleware('throttle:10,1,reinitialisation');

// Images des fiches : servies sans jeton, pour les balises <img>. Les noms de fichiers sont aléatoires.
Route::get('images/{chemin}', [ImageController::class, 'show'])
    ->where('chemin', '(produits|categories|fournisseurs|utilisateurs)/[A-Za-z0-9]+\\.(jpg|jpeg|png|webp)');

Route::middleware(['auth:sanctum', 'actif'])->group(function () {
    Route::post('logout', [AuthController::class, 'logout']);
    Route::get('me', [AuthController::class, 'me']);

    // Consultation : tous les rôles
    Route::apiResource('categories', CategorieController::class)
        ->parameters(['categories' => 'categorie'])->only(['index', 'show']);
    Route::get('produits/export', [ProduitController::class, 'export']);
    Route::apiResource('produits', ProduitController::class)->only(['index', 'show']);
    Route::apiResource('fournisseurs', FournisseurController::class)->only(['index', 'show']);
    Route::get('fournisseurs/{fournisseur}/mouvements', [FournisseurController::class, 'mouvements']);
    Route::get('alertes', [AlerteController::class, 'index']);
    Route::get('dashboard', [DashboardController::class, 'index']);

    Route::apiResource('inventaires', InventaireController::class)->only(['index', 'show']);
    Route::get('commandes', [CommandeController::class, 'index']);

    Route::post('erreurs', [ErreurController::class, 'store'])->middleware('throttle:10,1,erreurs');
    // Assistant : lecture seule, il répond selon le rôle de celui qui demande.
    Route::post('assistant', [AssistantController::class, 'store'])->middleware('throttle:30,1,assistant');

    Route::get('mouvements/export', [MouvementController::class, 'export']);
    // Un mouvement validé n'est ni modifié ni supprimé (RG-06) : pas de PUT ni de DELETE.
    Route::get('mouvements', [MouvementController::class, 'index']);

    // Ce qui change le stock : administrateur et magasinier, jamais le comptable.
    Route::middleware('role:admin,magasinier')->group(function () {
        Route::post('mouvements', [MouvementController::class, 'store']);
        Route::post('inventaires', [InventaireController::class, 'store']);
        Route::post('commandes/{commande}/reception', [CommandeController::class, 'reception']);
    });

    // Comptabilité : administrateur et comptable
    Route::middleware('role:admin,comptable')->group(function () {
        Route::get('comptabilite', [ComptabiliteController::class, 'index']);
        Route::get('comptabilite/export', [ComptabiliteController::class, 'export']);
        Route::apiResource('clotures', ClotureController::class)->only(['index', 'show', 'store']);
    });

    Route::middleware('role:admin')->group(function () {
        Route::apiResource('categories', CategorieController::class)
            ->parameters(['categories' => 'categorie'])->except(['index', 'show']);
        Route::apiResource('produits', ProduitController::class)->except(['index', 'show']);
        Route::apiResource('fournisseurs', FournisseurController::class)->except(['index', 'show']);
        Route::apiResource('users', UserController::class)->only(['index', 'store', 'update']);
        Route::get('commandes/propositions', [CommandeController::class, 'propositions']);
        Route::post('commandes', [CommandeController::class, 'store']);
        Route::post('commandes/{commande}/annulation', [CommandeController::class, 'annulation']);
        Route::apiResource('erreurs', ErreurController::class)->only(['index', 'update']);
        Route::delete('clotures/{cloture}', [ClotureController::class, 'destroy']);
        Route::get('journal', [JournalController::class, 'index']);
        Route::post('{type}/{id}/image', [ImageController::class, 'store'])
            ->whereIn('type', array_keys(ImageController::FICHES))->whereNumber('id');
        Route::delete('{type}/{id}/image', [ImageController::class, 'destroy'])
            ->whereIn('type', array_keys(ImageController::FICHES))->whereNumber('id');
    });
});
