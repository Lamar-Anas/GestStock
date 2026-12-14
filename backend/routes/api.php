<?php

use App\Http\Controllers\Api\AlerteController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategorieController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\FournisseurController;
use App\Http\Controllers\Api\MouvementController;
use App\Http\Controllers\Api\ProduitController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

Route::post('login', [AuthController::class, 'login'])->middleware('throttle:10,1');

Route::middleware(['auth:sanctum', 'actif'])->group(function () {
    Route::post('logout', [AuthController::class, 'logout']);
    Route::get('me', [AuthController::class, 'me']);

    // Consultation : administrateur et magasinier
    Route::apiResource('categories', CategorieController::class)
        ->parameters(['categories' => 'categorie'])->only(['index', 'show']);
    Route::apiResource('produits', ProduitController::class)->only(['index', 'show']);
    Route::apiResource('fournisseurs', FournisseurController::class)->only(['index', 'show']);
    Route::get('fournisseurs/{fournisseur}/mouvements', [FournisseurController::class, 'mouvements']);
    Route::get('alertes', [AlerteController::class, 'index']);
    Route::get('dashboard', [DashboardController::class, 'index']);

    // Un mouvement validé n'est ni modifié ni supprimé (RG-06) : pas de PUT ni de DELETE.
    Route::apiResource('mouvements', MouvementController::class)->only(['index', 'store']);

    Route::middleware('role:admin')->group(function () {
        Route::apiResource('categories', CategorieController::class)
            ->parameters(['categories' => 'categorie'])->except(['index', 'show']);
        Route::apiResource('produits', ProduitController::class)->except(['index', 'show']);
        Route::apiResource('fournisseurs', FournisseurController::class)->except(['index', 'show']);
        Route::apiResource('users', UserController::class)->only(['index', 'store', 'update']);
    });
});
