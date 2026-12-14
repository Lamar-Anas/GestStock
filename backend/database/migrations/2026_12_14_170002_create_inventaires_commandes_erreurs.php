<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('inventaires', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->string('note', 200)->nullable();
            $table->timestamps();
        });
        Schema::create('inventaire_lignes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('inventaire_id')->constrained('inventaires')->cascadeOnDelete();
            $table->foreignId('produit_id')->constrained('produits')->cascadeOnDelete();
            $table->unsignedInteger('stock_attendu');
            $table->unsignedInteger('quantite_comptee');
            $table->unique(['inventaire_id', 'produit_id']);
        });

        Schema::create('commandes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('fournisseur_id')->constrained('fournisseurs')->restrictOnDelete();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->enum('statut', ['en_cours', 'recue', 'annulee'])->default('en_cours')->index();
            $table->date('date_commande');
            $table->date('date_reception')->nullable();
            $table->timestamps();
        });
        Schema::create('commande_lignes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('commande_id')->constrained('commandes')->cascadeOnDelete();
            $table->foreignId('produit_id')->constrained('produits')->restrictOnDelete();
            $table->unsignedInteger('quantite');
            $table->decimal('prix_unitaire', 10, 2);
            $table->unsignedInteger('quantite_recue')->nullable();
            $table->unique(['commande_id', 'produit_id']);
        });

        Schema::create('erreurs', function (Blueprint $table) {
            $table->id();
            $table->char('empreinte', 64)->unique(); // regroupe les répétitions de la même erreur
            $table->enum('source', ['api', 'interface']);
            $table->string('type', 150);
            $table->text('message');
            $table->string('emplacement')->nullable();
            $table->string('page')->nullable();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->unsignedInteger('occurrences')->default(0);
            $table->boolean('resolue')->default(false)->index();
            $table->timestamp('derniere_fois')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['erreurs', 'commande_lignes', 'commandes', 'inventaire_lignes', 'inventaires'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
