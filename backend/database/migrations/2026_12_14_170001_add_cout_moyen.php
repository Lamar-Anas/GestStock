<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Coût moyen pondéré : chaque entrée garde son prix et met à jour le coût du produit. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('produits', function (Blueprint $table) {
            $table->decimal('cout_moyen', 14, 4)->default(0)->after('prix_vente');
        });
        Schema::table('mouvements_stock', function (Blueprint $table) {
            $table->decimal('prix_unitaire', 14, 4)->nullable()->after('quantite');
        });

        // Les anciennes entrées n'ont pas de prix : le coût de départ est le prix d'achat actuel.
        DB::table('produits')->update(['cout_moyen' => DB::raw('prix_achat')]);
    }

    public function down(): void
    {
        Schema::table('mouvements_stock', fn (Blueprint $table) => $table->dropColumn('prix_unitaire'));
        Schema::table('produits', fn (Blueprint $table) => $table->dropColumn('cout_moyen'));
    }
};
