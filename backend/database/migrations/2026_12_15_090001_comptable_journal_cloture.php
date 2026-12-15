<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Mot de passe oublié, rôle comptable, prix de vente des sorties, journal des actions et clôtures mensuelles. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        Schema::table('users', function (Blueprint $table) {
            $table->enum('role', ['admin', 'magasinier', 'comptable'])->default('magasinier')->change();
        });

        Schema::table('mouvements_stock', function (Blueprint $table) {
            $table->decimal('prix_vente', 10, 2)->nullable()->after('prix_unitaire');
        });

        // Mouvements antérieurs au coût moyen : sans prix, ils sont valorisés au prix d'achat de la fiche.
        DB::table('mouvements_stock')->whereNull('prix_unitaire')->update([
            'prix_unitaire' => DB::raw('(SELECT prix_achat FROM produits WHERE produits.id = mouvements_stock.produit_id)'),
        ]);
        // Ventes antérieures : le prix de vente de la fiche est la meilleure estimation disponible.
        DB::table('mouvements_stock')->where('type', 'sortie')->where('motif', 'vente')->update([
            'prix_vente' => DB::raw('(SELECT prix_vente FROM produits WHERE produits.id = mouvements_stock.produit_id)'),
        ]);

        Schema::create('journal', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('action', 30);
            $table->string('cible', 30);
            $table->unsignedBigInteger('cible_id')->nullable();
            $table->string('libelle', 200);
            $table->json('changements')->nullable();
            $table->timestamp('created_at')->useCurrent()->index();
        });

        Schema::create('clotures', function (Blueprint $table) {
            $table->id();
            $table->date('mois')->unique();
            $table->date('date_fin');
            $table->decimal('valeur_stock', 14, 2);
            $table->json('resume');
            $table->json('lignes');
            $table->foreignId('user_id')->constrained();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('clotures');
        Schema::dropIfExists('journal');
        Schema::table('mouvements_stock', fn (Blueprint $table) => $table->dropColumn('prix_vente'));
        DB::table('users')->where('role', 'comptable')->update(['role' => 'magasinier', 'actif' => false]);
        Schema::table('users', function (Blueprint $table) {
            $table->enum('role', ['admin', 'magasinier'])->default('magasinier')->change();
        });
        Schema::dropIfExists('password_reset_tokens');
    }
};
