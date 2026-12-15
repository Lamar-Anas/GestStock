<?php

namespace App\Models;

use App\Models\Concerns\Journalise;
use Illuminate\Database\Eloquent\Model;

/** Mois clôturé : sa valeur de stock est figée et plus aucun mouvement ne peut y être daté. */
class Cloture extends Model
{
    use Journalise;

    protected $fillable = ['mois', 'date_fin', 'valeur_stock', 'resume', 'lignes', 'user_id'];

    protected function casts(): array
    {
        return ['mois' => 'date', 'date_fin' => 'date', 'valeur_stock' => 'float', 'resume' => 'array', 'lignes' => 'array'];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    private const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

    /** « novembre 2026 » */
    public function libelle(): string
    {
        return self::MOIS[$this->mois->month - 1].' '.$this->mois->year;
    }

    /** Dernier jour clôturé, ou null. */
    public static function verrou(): ?string
    {
        return static::orderByDesc('date_fin')->first()?->date_fin->toDateString();
    }
}
