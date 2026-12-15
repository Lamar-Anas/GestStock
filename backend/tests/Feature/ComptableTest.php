<?php

namespace Tests\Feature;

use App\Mail\ReinitialisationMotDePasse;
use App\Models\Categorie;
use App\Models\Fournisseur;
use App\Models\Journal;
use App\Models\Produit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class ComptableTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private User $magasinier;
    private User $comptable;
    private Produit $produit;
    private Fournisseur $fournisseur;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = User::factory()->admin()->create();
        $this->magasinier = User::factory()->create();
        $this->comptable = User::factory()->create(['role' => 'comptable']);
        $this->fournisseur = Fournisseur::create(['nom' => 'Fournisseur', 'telephone' => '0500000000']);
        $this->produit = Produit::create([
            'categorie_id' => Categorie::create(['nom' => 'Divers'])->id, 'sku' => 'P-1', 'nom' => 'Produit',
            'unite' => 'pièce', 'prix_achat' => 10, 'prix_vente' => 20, 'seuil_alerte' => 2,
        ]);
    }

    private function mouvement(User $user, array $data)
    {
        return $this->actingAs($user, 'sanctum')->postJson('/api/mouvements', [
            'produit_id' => $this->produit->id, 'date_mouvement' => today()->toDateString(), ...$data,
        ]);
    }

    /** Envoie la demande et renvoie les paramètres du lien reçu par e-mail. */
    private function demander(User $user): array
    {
        $this->postJson('/api/mot-de-passe/oubli', ['email' => $user->email])->assertOk();
        $jeton = null;
        Notification::assertSentTo($user, ResetPassword::class, function ($n) use (&$jeton) { $jeton = $n->token; return true; });
        $mail = (new ResetPassword($jeton))->toMail($user);
        $this->assertInstanceOf(ReinitialisationMotDePasse::class, $mail);
        $this->assertTrue($mail->hasTo($user->email));
        $this->assertSame(60, $mail->minutes);
        parse_str(parse_url($mail->lien, PHP_URL_QUERY), $params);

        return $params;
    }

    public function test_mot_de_passe_oublie_puis_reinitialise(): void
    {
        Notification::fake();
        $message = $this->postJson('/api/mot-de-passe/oubli', ['email' => 'inconnu@gesstock.test'])->assertOk()->json('message');
        $params = $this->demander($this->magasinier);
        $this->assertSame($message, $this->postJson('/api/mot-de-passe/oubli', ['email' => 'autre@x.test'])->json('message'));
        Notification::assertCount(1);

        $this->magasinier->createToken('t');
        $this->postJson('/api/mot-de-passe/reinitialisation', [...$params, 'password' => 'nouveau-mdp', 'password_confirmation' => 'autre'])
            ->assertJsonValidationErrors('password');
        $this->postJson('/api/mot-de-passe/reinitialisation', [...$params, 'password' => 'nouveau-mdp', 'password_confirmation' => 'nouveau-mdp'])
            ->assertOk();
        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->postJson('/api/login', ['email' => $this->magasinier->email, 'password' => 'nouveau-mdp'])->assertOk();

        // Le lien ne sert qu'une fois.
        $this->postJson('/api/mot-de-passe/reinitialisation', [...$params, 'password' => 'encore-un', 'password_confirmation' => 'encore-un'])
            ->assertStatus(422);
        $this->assertTrue(Journal::where('action', 'reinitialisation')->exists());
    }

    public function test_limite_de_demandes_separee_de_la_connexion(): void
    {
        Notification::fake();
        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/login', ['email' => $this->magasinier->email, 'password' => 'faux']);
        }
        $this->postJson('/api/login', ['email' => $this->magasinier->email, 'password' => 'faux'])->assertStatus(429);
        $this->postJson('/api/mot-de-passe/oubli', ['email' => $this->magasinier->email])->assertOk();
        for ($i = 0; $i < 4; $i++) {
            $this->postJson('/api/mot-de-passe/oubli', ['email' => 'x@gesstock.test']);
        }
        $this->postJson('/api/mot-de-passe/oubli', ['email' => 'x@gesstock.test'])->assertStatus(429);
    }

    public function test_lien_expire_apres_60_minutes_et_compte_desactive(): void
    {
        Notification::fake();
        $params = $this->demander($this->magasinier);

        $this->travel(61)->minutes();
        $this->postJson('/api/mot-de-passe/reinitialisation', [...$params, 'password' => 'nouveau-mdp', 'password_confirmation' => 'nouveau-mdp'])
            ->assertStatus(422);
        $this->travelBack();

        $this->magasinier->update(['actif' => false]);
        DB::table('password_reset_tokens')->delete();
        $this->postJson('/api/mot-de-passe/oubli', ['email' => $this->magasinier->email])->assertOk();
        Notification::assertCount(1);
    }

    public function test_vente_garde_son_prix_et_comptable_en_lecture_seule(): void
    {
        $this->mouvement($this->magasinier, ['type' => 'entree', 'quantite' => 10, 'motif' => 'approvisionnement', 'fournisseur_id' => $this->fournisseur->id])->assertCreated();
        $this->mouvement($this->magasinier, ['type' => 'sortie', 'quantite' => 2, 'motif' => 'vente', 'prix_vente' => 25])
            ->assertCreated()->assertJsonPath('data.prix_vente', 25);
        $this->mouvement($this->magasinier, ['type' => 'sortie', 'quantite' => 1, 'motif' => 'vente'])->assertJsonPath('data.prix_vente', 20);
        $this->mouvement($this->magasinier, ['type' => 'sortie', 'quantite' => 1, 'motif' => 'perte', 'prix_vente' => 5])
            ->assertJsonValidationErrors('prix_vente');

        $this->mouvement($this->comptable, ['type' => 'sortie', 'quantite' => 1, 'motif' => 'vente'])->assertForbidden();
        $this->postJson('/api/inventaires', ['lignes' => []])->assertForbidden();
        $this->postJson('/api/produits', [])->assertForbidden();
        $this->getJson('/api/produits')->assertOk();
        $this->getJson('/api/mouvements')->assertOk();

        $r = $this->getJson('/api/comptabilite')->assertOk();
        $r->assertJsonPath('indicateurs.achats', 100)
            ->assertJsonPath('indicateurs.chiffre_affaires', 70)
            ->assertJsonPath('indicateurs.cout_ventes', 30)
            ->assertJsonPath('indicateurs.marge', 40)
            ->assertJsonPath('indicateurs.valeur_fin', 70)
            ->assertJsonPath('produits.0.classe', 'A');
        $this->get('/api/comptabilite/export')->assertOk();

        $this->actingAs($this->magasinier, 'sanctum')->getJson('/api/comptabilite')->assertForbidden();
        $this->getJson('/api/journal')->assertForbidden();
    }

    public function test_journal_des_actions(): void
    {
        $this->actingAs($this->admin, 'sanctum')->putJson("/api/produits/{$this->produit->id}", [
            ...$this->produit->only(['categorie_id', 'sku', 'nom', 'unite', 'seuil_alerte', 'prix_vente']), 'prix_achat' => 12,
        ])->assertOk();
        $this->mouvement($this->magasinier, ['type' => 'entree', 'quantite' => 3, 'motif' => 'approvisionnement', 'fournisseur_id' => $this->fournisseur->id]);

        $this->actingAs($this->comptable, 'sanctum')->getJson('/api/journal')->assertForbidden();
        $journal = $this->actingAs($this->admin, 'sanctum')->getJson('/api/journal')->assertOk()->json('data');
        $modifs = collect($journal)->where('action', 'modification')->values();
        $this->assertCount(1, $modifs); // le mouvement ne crée pas de ligne pour le stock ni le coût moyen
        $this->assertEquals(['prix_achat' => ['avant' => '10.00', 'apres' => '12.00']], $modifs[0]['changements']);
        $this->assertSame($this->admin->name, $modifs[0]['user']['name']);
    }

    public function test_cloture_mensuelle(): void
    {
        $this->travelTo(today()->subMonth()->startOfMonth()->addDays(4));
        $this->mouvement($this->magasinier, ['type' => 'entree', 'quantite' => 10, 'motif' => 'approvisionnement', 'fournisseur_id' => $this->fournisseur->id, 'prix_unitaire' => 12]);
        $this->mouvement($this->magasinier, ['type' => 'sortie', 'quantite' => 4, 'motif' => 'vente']);
        $this->travelBack();
        $mois = today()->subMonth()->format('Y-m');

        $this->actingAs($this->comptable, 'sanctum')->getJson('/api/clotures')->assertJsonPath('prochain', $mois);
        $this->postJson('/api/clotures', ['mois' => today()->format('Y-m')])->assertJsonValidationErrors('mois');
        $id = $this->postJson('/api/clotures', ['mois' => $mois])->assertCreated()
            ->assertJsonPath('data.valeur_stock', 72)->json('data.id');
        $this->postJson('/api/clotures', ['mois' => $mois])->assertJsonValidationErrors('mois');
        $this->getJson("/api/clotures/$id")->assertJsonPath('data.lignes.0.quantite', 6);

        // Plus aucun mouvement daté dans le mois clôturé.
        $this->mouvement($this->magasinier, ['type' => 'sortie', 'quantite' => 1, 'motif' => 'vente', 'date_mouvement' => today()->subMonth()->startOfMonth()->addDays(9)->toDateString()])
            ->assertJsonValidationErrors('date_mouvement');
        $this->mouvement($this->magasinier, ['type' => 'sortie', 'quantite' => 1, 'motif' => 'vente'])->assertCreated();

        $this->actingAs($this->comptable, 'sanctum')->deleteJson("/api/clotures/$id")->assertForbidden();
        $this->actingAs($this->admin, 'sanctum')->deleteJson("/api/clotures/$id")->assertNoContent();
    }
}
