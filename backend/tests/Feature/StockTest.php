<?php

namespace Tests\Feature;

use App\Models\Categorie;
use App\Models\Fournisseur;
use App\Models\MouvementStock;
use App\Models\Produit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StockTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $magasinier;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = User::factory()->admin()->create();
        $this->magasinier = User::factory()->create();
    }

    private function produit(int $stock = 0, int $seuil = 10): Produit
    {
        return Produit::factory()->create(['quantite_stock' => $stock, 'seuil_alerte' => $seuil]);
    }

    private function mouvement(Produit $produit, string $type, mixed $quantite, array $extra = [])
    {
        $defaut = $type === 'entree'
            ? ['fournisseur_id' => Fournisseur::factory()->create()->id]
            : ['motif' => 'vente'];

        return $this->actingAs($this->magasinier, 'sanctum')->postJson('/api/mouvements', [
            'produit_id' => $produit->id, 'type' => $type, 'quantite' => $quantite,
            'date_mouvement' => today()->toDateString(), ...$defaut, ...$extra,
        ]);
    }

    private function fiche(array $extra = []): array
    {
        return [
            'categorie_id' => Categorie::factory()->create()->id, 'sku' => 'REF-1', 'nom' => 'Produit test',
            'unite' => 'pièce', 'prix_achat' => 10, 'prix_vente' => 15, 'seuil_alerte' => 10, ...$extra,
        ];
    }

    /** Recette 2, 3, 4 et 5 */
    public function test_parcours_de_recette_du_stock(): void
    {
        $reponse = $this->actingAs($this->admin, 'sanctum')->postJson('/api/produits', $this->fiche())
            ->assertCreated()->assertJsonPath('data.etat', 'rupture');
        $produit = Produit::find($reponse->json('data.id'));
        $this->getJson('/api/alertes')->assertJsonCount(1, 'data');

        $this->mouvement($produit, 'entree', 25)->assertCreated();
        $this->assertSame(25, $produit->fresh()->quantite_stock);
        $this->getJson('/api/alertes')->assertJsonCount(0, 'data');

        $this->mouvement($produit, 'sortie', 18)->assertCreated();
        $this->getJson('/api/alertes')->assertJsonPath('data.0.etat', 'faible')
            ->assertJsonPath('data.0.quantite_stock', 7);

        $this->mouvement($produit, 'sortie', 15)->assertUnprocessable()
            ->assertJsonPath('errors.quantite.0', 'Stock insuffisant : 7 disponible(s).');
        $this->assertSame(7, $produit->fresh()->quantite_stock);
        $this->assertSame(2, MouvementStock::count());
    }

    /** Recette 6, RG-01 */
    public function test_reference_en_double_refusee(): void
    {
        $this->actingAs($this->admin, 'sanctum');
        $this->postJson('/api/produits', $this->fiche())->assertCreated();
        $this->postJson('/api/produits', $this->fiche())->assertUnprocessable()->assertJsonValidationErrors('sku');
    }

    /** Recette 7, RG-09 */
    public function test_suppression_refusee_si_mouvements(): void
    {
        $produit = $this->produit();
        $fournisseur = Fournisseur::factory()->create();
        $this->mouvement($produit, 'entree', 5, ['fournisseur_id' => $fournisseur->id])->assertCreated();

        $this->actingAs($this->admin, 'sanctum');
        $this->deleteJson("/api/produits/{$produit->id}")->assertUnprocessable();
        $this->deleteJson("/api/fournisseurs/{$fournisseur->id}")->assertUnprocessable();
        $this->assertModelExists($produit);
        $this->assertModelExists($fournisseur);

        $libre = $this->produit();
        $this->deleteJson("/api/produits/{$libre->id}")->assertOk();
        $this->assertModelMissing($libre);
    }

    /** RG-10 */
    public function test_categorie_non_vide_non_supprimable(): void
    {
        $produit = $this->produit();
        $this->actingAs($this->admin, 'sanctum')
            ->deleteJson("/api/categories/{$produit->categorie_id}")->assertUnprocessable();
    }

    /** RG-02 */
    public function test_quantite_entiere_strictement_positive(): void
    {
        $produit = $this->produit(50);
        foreach ([0, -3, 1.5, 'abc', null] as $quantite) {
            $this->mouvement($produit, 'sortie', $quantite)->assertJsonValidationErrors('quantite');
        }
        $this->assertSame(50, $produit->fresh()->quantite_stock);
    }

    /** RG-04 */
    public function test_fournisseur_obligatoire_pour_une_entree(): void
    {
        $this->mouvement($this->produit(), 'entree', 5, ['fournisseur_id' => null])
            ->assertJsonValidationErrors('fournisseur_id');
    }

    /** RG-05 et BF-08 */
    public function test_stock_initial_trace_et_fiche_sans_effet_sur_le_stock(): void
    {
        $fiche = $this->fiche(['stock_initial' => 12]);
        $id = $this->actingAs($this->admin, 'sanctum')->postJson('/api/produits', $fiche)
            ->assertCreated()->assertJsonPath('data.quantite_stock', 12)->json('data.id');
        $this->assertDatabaseHas('mouvements_stock', [
            'produit_id' => $id, 'type' => 'entree', 'quantite' => 12, 'motif' => 'stock initial',
        ]);

        $this->putJson("/api/produits/$id", [...$fiche, 'quantite_stock' => 999, 'stock_initial' => 999])->assertOk();
        $this->assertSame(12, Produit::find($id)->quantite_stock);
    }

    /** RG-06 */
    public function test_mouvement_immuable_et_correction_expliquee(): void
    {
        $produit = $this->produit(10);
        $id = $this->mouvement($produit, 'sortie', 4)->json('data.id');
        $this->actingAs($this->admin, 'sanctum');
        $this->putJson("/api/mouvements/$id", ['quantite' => 1])->assertNotFound();
        $this->deleteJson("/api/mouvements/$id")->assertNotFound();

        $correction = ['motif' => 'correction', 'fournisseur_id' => null];
        $this->mouvement($produit, 'entree', 4, $correction)->assertJsonValidationErrors('precision');
        $this->mouvement($produit, 'entree', 4, [...$correction, 'precision' => 'erreur de saisie'])
            ->assertCreated()->assertJsonPath('data.motif', 'correction : erreur de saisie');
        $this->assertSame(10, $produit->fresh()->quantite_stock);
    }

    /** RG-11 */
    public function test_date_future_refusee(): void
    {
        $this->mouvement($this->produit(5), 'sortie', 1, ['date_mouvement' => today()->addDay()->toDateString()])
            ->assertJsonValidationErrors('date_mouvement');
    }

    /** RG-07 et RG-08 : le filtre SQL et l'état calculé doivent concorder, limites comprises. */
    public function test_etats_de_stock(): void
    {
        foreach ([[0, 10, 'rupture'], [1, 10, 'faible'], [10, 10, 'faible'], [11, 10, 'normal'], [0, 0, 'rupture'], [1, 0, 'normal']] as [$stock, $seuil, $etat]) {
            $produit = $this->produit($stock, $seuil);
            $this->assertSame($etat, $produit->etat());
            $this->assertTrue(Produit::query()->etat($etat)->whereKey($produit->id)->exists());
            $this->assertSame($etat !== 'normal', Produit::enAlerte()->whereKey($produit->id)->exists());
        }
    }

    /** BF-19, BF-20 et RG-12 */
    public function test_tableau_de_bord(): void
    {
        $produit = $this->produit();
        $this->mouvement($produit, 'entree', 30);
        $this->mouvement($produit, 'sortie', 5);

        $graphique = $this->getJson('/api/dashboard?jours=30')->assertOk()
            ->assertJsonPath('produits', 1)->assertJsonPath('fournisseurs', 1)
            ->assertJsonPath('valeur_stock', 250)->assertJsonPath('alertes.total', 0)
            ->assertJsonCount(2, 'derniers_mouvements')->assertJsonCount(30, 'graphique')
            ->json('graphique');
        $this->assertSame(['date' => today()->toDateString(), 'entrees' => 30, 'sorties' => 5], end($graphique));
        $this->getJson('/api/dashboard?jours=12')->assertUnprocessable();
    }

    /** BF-09, BF-14 et BF-15 */
    public function test_recherche_et_filtres(): void
    {
        $a = Produit::factory()->create(['nom' => 'Souris', 'sku' => 'AAA-1', 'quantite_stock' => 50]);
        Produit::factory()->create(['nom' => 'Clavier', 'sku' => 'BBB-1']);
        $this->mouvement($a, 'sortie', 1, ['date_mouvement' => today()->subDays(5)->toDateString()]);
        $this->mouvement($a, 'entree', 2);

        $this->getJson('/api/produits?search=sour')->assertJsonCount(1, 'data');
        $this->getJson('/api/produits?search=BBB')->assertJsonPath('data.0.nom', 'Clavier');
        $this->getJson('/api/produits?etat=rupture')->assertJsonCount(1, 'data')
            ->assertJsonPath('stats', ['total' => 2, 'normal' => 1, 'faible' => 0, 'rupture' => 1]);
        $fournisseur = Fournisseur::first();
        $this->getJson("/api/produits?fournisseur_id={$fournisseur->id}")->assertJsonCount(1, 'data')->assertJsonPath('data.0.nom', 'Souris');
        $this->getJson('/api/mouvements')->assertJsonPath('aujourdhui', ['entrees' => 2, 'sorties' => 0]);
        $fournisseur->update(['ville' => 'Agadir']);
        $this->getJson('/api/fournisseurs?ville=Agadir')->assertJsonPath('data.0.mouvements_count', 1)
            ->assertJsonPath('stats.villes', ['Agadir'])->assertJsonPath('stats.approvisionnements_mois', 1);
        $this->getJson('/api/fournisseurs?ville=Rabat')->assertJsonCount(0, 'data');
        $this->getJson('/api/mouvements')->assertJsonCount(2, 'data')->assertJsonPath('data.0.type', 'entree');
        $this->getJson('/api/mouvements?type=sortie')->assertJsonCount(1, 'data');
        $this->getJson('/api/mouvements?date_debut='.today()->toDateString())->assertJsonCount(1, 'data');
        $this->getJson('/api/mouvements?date_fin='.today()->subDay()->toDateString())->assertJsonCount(1, 'data');
    }
}
