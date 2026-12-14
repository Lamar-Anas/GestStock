<?php

namespace Tests\Feature;

use App\Models\Produit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AccesTest extends TestCase
{
    use RefreshDatabase;

    /** Recette 1, BF-03 */
    public function test_api_interdite_sans_connexion(): void
    {
        foreach (['me', 'produits', 'categories', 'fournisseurs', 'mouvements', 'alertes', 'dashboard', 'users'] as $route) {
            $this->getJson("/api/$route")->assertUnauthorized();
        }
        $this->get('/api/produits')->assertUnauthorized(); // même sans en-tête Accept
    }

    /** BF-01 et BF-02 */
    public function test_connexion_puis_deconnexion(): void
    {
        $user = User::factory()->create();
        $token = $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])
            ->assertOk()->assertJsonPath('user.role', 'magasinier')->json('token');

        $this->assertNotNull($user->fresh()->derniere_connexion);
        $this->withToken($token)->getJson('/api/me')->assertOk();
        $this->withToken($token)->postJson('/api/logout')->assertOk();
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/me')->assertUnauthorized();
    }

    public function test_message_identique_si_email_ou_mot_de_passe_faux(): void
    {
        $user = User::factory()->create();
        $a = $this->postJson('/api/login', ['email' => $user->email, 'password' => 'faux'])->assertUnauthorized();
        $b = $this->postJson('/api/login', ['email' => 'inconnu@test.ma', 'password' => 'faux'])->assertUnauthorized();
        $this->assertSame($a->json('message'), $b->json('message'));
    }

    /** Recette 8 et matrice des droits */
    public function test_magasinier_limite_a_la_consultation_et_aux_mouvements(): void
    {
        $produit = Produit::factory()->create();
        $this->actingAs(User::factory()->create(), 'sanctum');

        $this->deleteJson("/api/produits/{$produit->id}")->assertForbidden();
        $this->putJson("/api/produits/{$produit->id}")->assertForbidden();
        foreach (['produits', 'categories', 'fournisseurs', 'users'] as $route) {
            $this->postJson("/api/$route")->assertForbidden();
        }
        $this->getJson('/api/users')->assertForbidden();
        foreach (['produits', 'categories', 'fournisseurs', 'mouvements', 'alertes', 'dashboard'] as $route) {
            $this->getJson("/api/$route")->assertOk();
        }
        $this->assertModelExists($produit);
    }

    /** BF-04 */
    public function test_compte_desactive_deconnecte_et_bloque(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('t')->plainTextToken;

        $this->actingAs(User::factory()->admin()->create(), 'sanctum')->putJson("/api/users/{$user->id}", [
            'name' => $user->name, 'email' => $user->email, 'role' => 'magasinier', 'actif' => false,
        ])->assertOk();

        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/me')->assertUnauthorized();
        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])->assertUnauthorized();
    }

    public function test_admin_ne_peut_pas_se_bloquer_lui_meme(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin, 'sanctum')->putJson("/api/users/{$admin->id}", [
            'name' => $admin->name, 'email' => $admin->email, 'role' => 'magasinier', 'actif' => false,
        ])->assertJsonValidationErrors(['role', 'actif']);
    }

    public function test_element_inconnu(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum')->getJson('/api/produits/999')
            ->assertNotFound()->assertJsonPath('message', 'Élément introuvable.');
    }
}
