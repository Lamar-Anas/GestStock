<?php

namespace Tests\Feature;

use App\Mail\RuptureStock;
use App\Models\Commande;
use App\Models\Erreur;
use App\Models\Fournisseur;
use App\Models\MouvementStock;
use App\Models\Produit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Route;
use RuntimeException;
use Tests\TestCase;

class AmeliorationsTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $magasinier;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        $this->admin = User::factory()->admin()->create();
        $this->magasinier = User::factory()->create();
        $this->actingAs($this->admin, 'sanctum');
    }

    private function produit(array $extra = []): Produit
    {
        return Produit::factory()->create(['quantite_stock' => 0, 'seuil_alerte' => 10, 'prix_achat' => 10, ...$extra]);
    }

    private function mouvement(Produit $produit, array $extra)
    {
        return $this->postJson('/api/mouvements', [
            'produit_id' => $produit->id, 'date_mouvement' => today()->toDateString(), ...$extra,
        ]);
    }

    private function entree(Produit $produit, int $quantite, mixed $prix = null)
    {
        return $this->mouvement($produit, [
            'type' => 'entree', 'quantite' => $quantite, 'prix_unitaire' => $prix,
            'fournisseur_id' => Fournisseur::factory()->create()->id,
        ]);
    }

    public function test_cout_moyen_pondere(): void
    {
        $produit = $this->produit();
        $this->entree($produit, 10, 10)->assertCreated();
        $this->entree($produit, 30, 14)->assertCreated();
        $this->assertSame(13.0, $produit->fresh()->cout_moyen); // (10×10 + 30×14) / 40

        // Une sortie garde le coût moyen et en conserve la valeur.
        $this->mouvement($produit, ['type' => 'sortie', 'quantite' => 20, 'motif' => 'vente'])
            ->assertCreated()->assertJsonPath('data.prix_unitaire', 13);
        $this->getJson('/api/dashboard')->assertJsonPath('valeur_stock', 260);

        // Changer le prix d'achat ne réévalue plus le stock existant.
        $fiche = $produit->fresh()->only(['categorie_id', 'sku', 'nom', 'unite', 'prix_vente', 'seuil_alerte']);
        $this->putJson("/api/produits/{$produit->id}", [...$fiche, 'prix_achat' => 99, 'cout_moyen' => 1])->assertOk();
        $this->getJson('/api/dashboard')->assertJsonPath('valeur_stock', 260);

        // Sans prix saisi, l'entrée prend celui de la fiche ; une correction reste au coût moyen.
        $this->entree($produit, 1)->assertJsonPath('data.prix_unitaire', 99);
        $cout = $produit->fresh()->cout_moyen;
        $this->mouvement($produit, ['type' => 'entree', 'quantite' => 5, 'motif' => 'correction', 'precision' => 'x'])->assertCreated();
        $this->assertSame($cout, $produit->fresh()->cout_moyen);
        $this->mouvement($produit, ['type' => 'sortie', 'quantite' => 1, 'motif' => 'vente', 'prix_unitaire' => 5])
            ->assertJsonValidationErrors('prix_unitaire');
    }

    public function test_export_csv(): void
    {
        $this->produit(['nom' => '=1+1', 'prix_achat' => 12.5, 'quantite_stock' => 4]);
        $this->produit(['nom' => 'Autre', 'quantite_stock' => 50]);
        $csv = $this->get('/api/produits/export?etat=faible')->assertOk()->streamedContent();
        $this->assertStringStartsWith("\xEF\xBB\xBFRéférence;", $csv);
        $this->assertStringContainsString("'=1+1", $csv);
        $this->assertStringContainsString(';12,5;', $csv);
        $this->assertStringNotContainsString('Autre', $csv);

        $this->entree(Produit::first(), 2);
        $this->assertCount(3, explode("\n", $this->get('/api/mouvements/export?type=entree')->assertOk()->streamedContent()));
    }

    public function test_inventaire_corrige_les_ecarts(): void
    {
        $a = $this->produit(['quantite_stock' => 10]);
        $b = $this->produit(['quantite_stock' => 5]);
        $c = $this->produit(['quantite_stock' => 7]);
        $ligne = fn ($p, $attendu, $compte) => ['produit_id' => $p->id, 'stock_attendu' => $attendu, 'quantite_comptee' => $compte];

        // Stock modifié pendant le comptage : rien n'est enregistré, même pour les autres produits.
        $this->actingAs($this->magasinier, 'sanctum');
        $this->postJson('/api/inventaires', ['lignes' => [$ligne($a, 10, 8), $ligne($b, 9, 5)]])
            ->assertJsonValidationErrors("produit_{$b->id}");
        $this->assertSame(10, $a->fresh()->quantite_stock);
        $this->assertDatabaseCount('inventaires', 0);

        $id = $this->postJson('/api/inventaires', ['note' => 'Décembre', 'lignes' => [$ligne($a, 10, 8), $ligne($b, 5, 9), $ligne($c, 7, 7)]])
            ->assertCreated()->json('data.id');
        $this->assertSame([8, 9, 7], [$a->fresh()->quantite_stock, $b->fresh()->quantite_stock, $c->fresh()->quantite_stock]);
        $this->assertSame(2, MouvementStock::count());
        $this->assertDatabaseHas('mouvements_stock', [
            'produit_id' => $a->id, 'type' => 'sortie', 'quantite' => 2, 'motif' => "correction : inventaire n° $id (attendu 10, compté 8)",
        ]);
        $this->getJson('/api/inventaires')->assertJsonPath('data.0.lignes_count', 3)->assertJsonPath('data.0.ecarts_count', 2);
        $this->getJson("/api/inventaires/$id")->assertJsonCount(3, 'data');
        $this->postJson('/api/inventaires', ['lignes' => [$ligne($a, 8, -1)]])->assertUnprocessable();
    }

    public function test_commande_proposee_creee_puis_recue(): void
    {
        $fournisseur = Fournisseur::factory()->create();
        $autre = Fournisseur::factory()->create();
        $a = $this->produit();
        $b = $this->produit(['quantite_stock' => 4]);
        $this->produit(['quantite_stock' => 100]);
        $this->mouvement($a, ['type' => 'entree', 'quantite' => 3, 'fournisseur_id' => $fournisseur->id])->assertCreated();

        $lignes = $this->getJson('/api/commandes/propositions')->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.fournisseur_id', $fournisseur->id)->assertJsonPath('data.0.quantite', 17)->json('data');
        $this->postJson('/api/commandes', ['lignes' => $lignes])->assertJsonValidationErrors('lignes.1.fournisseur_id');

        $lignes[0]['prix_unitaire'] = 20;
        $lignes[1]['fournisseur_id'] = $autre->id;
        $this->postJson('/api/commandes', ['lignes' => $lignes])->assertCreated()->assertJsonCount(2, 'data');
        $this->getJson('/api/commandes/propositions')->assertJsonCount(0, 'data');
        $this->postJson('/api/commandes', ['lignes' => $lignes])->assertJsonValidationErrors('lignes');
        $this->deleteJson("/api/produits/{$b->id}")->assertUnprocessable();
        $this->deleteJson("/api/fournisseurs/{$autre->id}")->assertUnprocessable();

        // Le magasinier réceptionne, mais ne commande pas et n'annule pas.
        $commande = Commande::where('fournisseur_id', $fournisseur->id)->first();
        $ligne = $commande->lignes()->first();
        $this->actingAs($this->magasinier, 'sanctum');
        $this->postJson('/api/commandes', ['lignes' => $lignes])->assertForbidden();
        $this->postJson("/api/commandes/{$commande->id}/annulation")->assertForbidden();
        $recevoir = fn ($quantite) => $this->postJson("/api/commandes/{$commande->id}/reception", [
            'reference_bon' => 'BL-9', 'lignes' => [['id' => $ligne->id, 'quantite_recue' => $quantite]],
        ]);
        $recevoir(0)->assertJsonValidationErrors('lignes');
        $recevoir(17)->assertOk();
        $this->assertSame(20, $a->fresh()->quantite_stock);
        $this->assertSame(18.5, $a->fresh()->cout_moyen); // (3×10 + 17×20) / 20
        $this->assertDatabaseHas('mouvements_stock', ['reference_bon' => 'BL-9', 'quantite' => 17, 'fournisseur_id' => $fournisseur->id]);
        $recevoir(17)->assertJsonValidationErrors('statut');
        $this->assertSame(20, $a->fresh()->quantite_stock);

        // Une commande annulée libère le produit pour une nouvelle proposition.
        $this->actingAs($this->admin, 'sanctum');
        $autreCommande = Commande::where('fournisseur_id', $autre->id)->first();
        $this->postJson("/api/commandes/{$autreCommande->id}/annulation")->assertOk();
        $this->getJson('/api/commandes/propositions')->assertJsonCount(1, 'data');
        $this->getJson('/api/commandes?statut=annulee')->assertJsonCount(1, 'data');
    }

    public function test_email_envoye_seulement_au_passage_en_rupture(): void
    {
        User::factory()->admin()->create(['actif' => false]);
        $produit = $this->produit(['quantite_stock' => 5]);
        $sortie = ['type' => 'sortie', 'quantite' => 3, 'motif' => 'vente'];
        $this->mouvement($produit, $sortie)->assertCreated();
        Mail::assertNothingSent();
        $this->mouvement($produit, $sortie)->assertUnprocessable();
        Mail::assertNothingSent();

        $this->mouvement($produit, [...$sortie, 'quantite' => 2])->assertCreated();
        Mail::assertSent(RuptureStock::class, 1);
        Mail::assertSent(RuptureStock::class, fn ($mail) => $mail->hasTo($this->admin->email));
        $this->assertStringContainsString($produit->sku, (new RuptureStock(collect([$produit])))->render());
    }

    public function test_un_seul_email_pour_un_inventaire(): void
    {
        $lignes = collect([1, 2, 3])->map(fn ($stock) => [
            'produit_id' => $this->produit(['quantite_stock' => $stock])->id, 'stock_attendu' => $stock, 'quantite_comptee' => 0,
        ]);
        $this->postJson('/api/inventaires', ['lignes' => $lignes->all()])->assertCreated();
        Mail::assertSent(RuptureStock::class, 1);
        Mail::assertSent(RuptureStock::class, fn ($mail) => $mail->produits->count() === 3);
    }

    public function test_suivi_des_erreurs(): void
    {
        Route::middleware('api')->get('/api/panne', fn () => throw new RuntimeException('Panne test'));
        $this->getJson('/api/panne')->assertServerError();
        $this->getJson('/api/panne')->assertServerError();
        $this->getJson('/api/produits/999')->assertNotFound(); // pas une erreur de l'application

        $id = $this->getJson('/api/erreurs')->assertJsonCount(1, 'data')->assertJsonPath('data.0.occurrences', 2)
            ->assertJsonPath('data.0.message', 'Panne test')->json('data.0.id');
        $this->patchJson("/api/erreurs/$id", ['resolue' => true])->assertOk();
        $this->getJson('/api/erreurs')->assertJsonCount(0, 'data');
        $this->getJson('/api/panne');
        $this->assertFalse(Erreur::find($id)->resolue);

        $this->actingAs($this->magasinier, 'sanctum');
        $this->postJson('/api/erreurs', ['type' => 'TypeError', 'message' => 'x is undefined', 'page' => '/produits'])->assertNoContent();
        $this->getJson('/api/erreurs')->assertForbidden();
        $this->assertDatabaseHas('erreurs', ['source' => 'interface', 'user_id' => $this->magasinier->id]);
    }
}
