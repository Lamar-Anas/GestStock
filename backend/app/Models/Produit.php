<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Concerns\AvecImage;
use App\Models\Concerns\Journalise;
use Illuminate\Database\Eloquent\Model;

class Produit extends Model
{
    use HasFactory, AvecImage, Journalise;

    /** Le stock et le coût moyen changent à chaque mouvement : l'historique des mouvements les trace déjà. */
    public function nonJournalises(): array
    {
        return ['quantite_stock', 'cout_moyen'];
    }

    // quantite_stock et cout_moyen sont volontairement absents : seul StockService les modifie (RG-05).
    protected $fillable = [
        'categorie_id', 'sku', 'nom', 'description', 'unite',
        'prix_achat', 'prix_vente', 'seuil_alerte',
    ];

    protected $attributes = [
        'quantite_stock' => 0,
        'seuil_alerte' => 5,
        'unite' => 'pièce',
        'prix_achat' => 0,
        'prix_vente' => 0,
    ];

    protected function casts(): array
    {
        return [
            'prix_achat' => 'float',
            'prix_vente' => 'float',
            'cout_moyen' => 'float',
            'quantite_stock' => 'integer',
            'seuil_alerte' => 'integer',
        ];
    }

    /** Sans entrée, le seul coût connu est le prix d'achat de la fiche. */
    protected static function booted(): void
    {
        static::creating(fn (Produit $produit) => $produit->cout_moyen ??= $produit->prix_achat);
    }

    public function categorie()
    {
        return $this->belongsTo(Categorie::class);
    }

    public function mouvements()
    {
        return $this->hasMany(MouvementStock::class);
    }

    /** RG-12, au coût moyen pondéré. */
    public function valeur(): float
    {
        return round($this->quantite_stock * $this->cout_moyen, 2);
    }

    /** RG-07 et RG-08 */
    public function etat(): string
    {
        return match (true) {
            $this->quantite_stock === 0 => 'rupture',
            $this->quantite_stock <= $this->seuil_alerte => 'faible',
            default => 'normal',
        };
    }

    /** Équivalent SQL de etat(). */
    public function scopeEtat(Builder $query, string $etat): void
    {
        match ($etat) {
            'rupture' => $query->where('quantite_stock', 0),
            'faible' => $query->where('quantite_stock', '>', 0)
                ->whereColumn('quantite_stock', '<=', 'seuil_alerte'),
            default => $query->where('quantite_stock', '>', 0)
                ->whereColumn('quantite_stock', '>', 'seuil_alerte'),
        };
    }

    public function scopeEnAlerte(Builder $query): void
    {
        $query->where(fn ($q) => $q->where('quantite_stock', 0)
            ->orWhereColumn('quantite_stock', '<=', 'seuil_alerte'));
    }
}
