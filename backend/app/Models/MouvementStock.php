<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class MouvementStock extends Model
{
    public const MOTIFS_ENTREE = ['approvisionnement', 'correction'];

    public const MOTIFS_SORTIE = ['vente', 'usage interne', 'perte', 'casse', 'correction'];

    protected $table = 'mouvements_stock';

    protected $fillable = [
        'produit_id', 'fournisseur_id', 'user_id', 'type',
        'quantite', 'prix_unitaire', 'prix_vente', 'motif', 'reference_bon', 'date_mouvement',
    ];

    protected function casts(): array
    {
        return ['quantite' => 'integer', 'prix_unitaire' => 'float', 'prix_vente' => 'float'];
    }

    public function produit()
    {
        return $this->belongsTo(Produit::class);
    }

    public function fournisseur()
    {
        return $this->belongsTo(Fournisseur::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function scopeRecents(Builder $query): void
    {
        $query->orderByDesc('date_mouvement')->orderByDesc('id');
    }
}
