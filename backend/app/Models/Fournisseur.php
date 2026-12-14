<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Fournisseur extends Model
{
    use HasFactory;

    protected $fillable = ['nom', 'contact', 'telephone', 'email', 'adresse', 'ville'];

    public function mouvements()
    {
        return $this->hasMany(MouvementStock::class);
    }
}
