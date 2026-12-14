<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class InventaireLigne extends Model
{
    public $timestamps = false;

    protected $fillable = ['produit_id', 'stock_attendu', 'quantite_comptee'];

    protected $casts = ['stock_attendu' => 'integer', 'quantite_comptee' => 'integer'];

    public function produit()
    {
        return $this->belongsTo(Produit::class);
    }
}
