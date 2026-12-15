<?php

namespace Tests\Feature;

use App\Models\Categorie;
use App\Models\Journal;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ImageTest extends TestCase
{
    use RefreshDatabase;

    // Une vraie image PNG de 1 × 1 pixel (GD n'est pas nécessaire).
    private const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

    private User $admin;
    private Categorie $categorie;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
        $this->admin = User::factory()->admin()->create();
        $this->categorie = Categorie::create(['nom' => 'Papeterie']);
    }

    private function png(string $nom = 'photo.png'): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($nom, base64_decode(self::PNG));
    }

    /** Vrai fichier temporaire : son type est lu dans son contenu, pas dans son nom. */
    private function fichier(string $nom, string $contenu): UploadedFile
    {
        $chemin = tempnam(sys_get_temp_dir(), 'img');
        file_put_contents($chemin, $contenu);

        return new UploadedFile($chemin, $nom, null, null, true);
    }

    private function envoyer(User $user, UploadedFile $fichier, string $url = null)
    {
        return $this->actingAs($user, 'sanctum')
            ->post($url ?? "/api/categories/{$this->categorie->id}/image", ['image' => $fichier], ['Accept' => 'application/json']);
    }

    public function test_ajout_remplacement_affichage_et_retrait(): void
    {
        $url = $this->envoyer($this->admin, $this->png())->assertOk()->json('image_url');
        $premier = $this->categorie->fresh()->image;
        Storage::disk('public')->assertExists($premier);
        $this->assertStringStartsWith('categories/', $premier);
        $this->assertStringEndsWith($premier, $url);

        $this->get(parse_url($url, PHP_URL_PATH))->assertOk()->assertHeader('Content-Type', 'image/png');
        $this->actingAs($this->admin, 'sanctum')->getJson("/api/categories/{$this->categorie->id}")
            ->assertJsonPath('data.image_url', $url);

        // Remplacer efface l'ancien fichier.
        $this->envoyer($this->admin, $this->png('autre.png'))->assertOk();
        Storage::disk('public')->assertMissing($premier);
        $second = $this->categorie->fresh()->image;

        $this->actingAs($this->admin, 'sanctum')->deleteJson("/api/categories/{$this->categorie->id}/image")->assertOk();
        Storage::disk('public')->assertMissing($second);
        $this->assertNull($this->categorie->fresh()->image);

        $journal = Journal::where('cible', 'categorie')->where('action', 'modification')->pluck('changements')->all();
        $this->assertSame([
            ['image' => ['avant' => false, 'apres' => true]],
            ['image' => ['avant' => true, 'apres' => true]],
            ['image' => ['avant' => true, 'apres' => false]],
        ], $journal);
    }

    public function test_refus(): void
    {
        $this->envoyer(User::factory()->create(), $this->png())->assertForbidden();
        $this->envoyer(User::factory()->create(['role' => 'comptable']), $this->png())->assertForbidden();

        // Un texte renommé en .png, un SVG ou un fichier trop lourd sont refusés.
        $this->envoyer($this->admin, $this->fichier('faux.png', 'pas une image'))
            ->assertStatus(422)->assertJsonPath('errors.image.0', "L'image doit être au format JPG, PNG ou WebP.");
        $this->envoyer($this->admin, $this->fichier('a.png', '<svg xmlns="http://www.w3.org/2000/svg"></svg>'))->assertStatus(422);
        $this->envoyer($this->admin, UploadedFile::fake()->create('lourd.png', 3000, 'image/png'))->assertStatus(422);
        $this->envoyer($this->admin, $this->png(), '/api/commandes/1/image')->assertNotFound();
        $this->envoyer($this->admin, $this->png(), '/api/produits/999/image')->assertNotFound();

        $this->get('/api/images/categories/..%2F..%2F.env')->assertNotFound();
        $this->get('/api/images/categories/absente.png')->assertNotFound();
        $this->assertNull($this->categorie->fresh()->image);
    }

    public function test_supprimer_la_fiche_supprime_son_image(): void
    {
        $this->envoyer($this->admin, $this->png())->assertOk();
        $chemin = $this->categorie->fresh()->image;
        $this->actingAs($this->admin, 'sanctum')->deleteJson("/api/categories/{$this->categorie->id}")->assertOk();
        Storage::disk('public')->assertMissing($chemin);

        $this->envoyer($this->admin, $this->png(), "/api/users/{$this->admin->id}/image")->assertOk();
        $this->actingAs($this->admin->refresh(), 'sanctum')->getJson('/api/me')->assertJsonPath('data.image_url', fn ($u) => str_contains($u, '/api/images/utilisateurs/'));
    }
}
