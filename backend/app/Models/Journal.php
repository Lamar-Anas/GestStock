<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Qui a fait quoi : créations, modifications et suppressions de fiches, comptes, commandes et clôtures. */
class Journal extends Model
{
    public const UPDATED_AT = null;

    protected $table = 'journal';

    protected $fillable = ['user_id', 'action', 'cible', 'cible_id', 'libelle', 'changements'];

    protected function casts(): array
    {
        return ['changements' => 'array'];
    }

    private const CIBLES = [
        Produit::class => 'produit',
        Categorie::class => 'categorie',
        Fournisseur::class => 'fournisseur',
        User::class => 'utilisateur',
        Commande::class => 'commande',
        Cloture::class => 'cloture',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public static function noter(string $action, Model $cible, ?array $changements = null, ?User $auteur = null): void
    {
        $auteur ??= auth()->user();
        if (! $auteur) {
            return; // données de démonstration, commandes en ligne de commande
        }

        static::create([
            'user_id' => $auteur->id,
            'action' => $action,
            'cible' => self::CIBLES[$cible::class] ?? class_basename($cible),
            'cible_id' => $cible->getKey(),
            'libelle' => mb_substr(match (true) {
                $cible instanceof Commande => $cible->reference(),
                $cible instanceof Cloture => 'Mois de '.$cible->libelle(),
                $cible instanceof User => $cible->name,
                default => $cible->nom,
            }, 0, 200),
            'changements' => $changements,
        ]);
    }
}
