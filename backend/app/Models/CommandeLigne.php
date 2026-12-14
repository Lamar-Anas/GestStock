<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CommandeLigne extends Model
{
    public $timestamps = false;

    protected $fillable = ['produit_id', 'quantite', 'prix_unitaire', 'quantite_recue'];

    protected $casts = ['quantite' => 'integer', 'prix_unitaire' => 'float', 'quantite_recue' => 'integer'];

    public function commande()
    {
        return $this->belongsTo(Commande::class);
    }

    public function produit()
    {
        return $this->belongsTo(Produit::class);
    }
}
