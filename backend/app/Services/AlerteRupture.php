<?php

namespace App\Services;

use App\Mail\RuptureStock;
use App\Models\Produit;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;

/** Prévient les administrateurs par e-mail : un seul message par requête, même pour plusieurs ruptures. */
class AlerteRupture
{
    private array $produits = [];

    public function ajouter(int $produitId): void
    {
        // Après validation de la transaction seulement, et après la réponse :
        // une panne de messagerie ne bloque jamais un mouvement de stock.
        DB::afterCommit(function () use ($produitId) {
            $this->produits[] = $produitId;
            defer(fn () => $this->envoyer(), 'alerte-rupture');
        });
    }

    public function envoyer(): void
    {
        $produits = Produit::whereKey($this->produits)->where('quantite_stock', 0)->orderBy('nom')->get();
        $this->produits = [];
        if ($produits->isEmpty()) {
            return;
        }

        foreach (User::where('role', 'admin')->where('actif', true)->pluck('email') as $email) {
            Mail::to($email)->send(new RuptureStock($produits));
        }
    }
}
