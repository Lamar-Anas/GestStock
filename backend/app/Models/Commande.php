<?php

namespace App\Models;

use App\Models\Concerns\Journalise;
use Illuminate\Database\Eloquent\Model;

class Commande extends Model
{
    use Journalise;

    protected $fillable = ['fournisseur_id', 'user_id', 'statut', 'date_commande', 'date_reception'];

    protected $attributes = ['statut' => 'en_cours'];

    public function fournisseur()
    {
        return $this->belongsTo(Fournisseur::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function lignes()
    {
        return $this->hasMany(CommandeLigne::class);
    }

    public function reference(): string
    {
        return sprintf('CMD-%04d', $this->id);
    }
}
