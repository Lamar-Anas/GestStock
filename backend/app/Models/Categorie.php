<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Concerns\AvecImage;
use App\Models\Concerns\Journalise;
use Illuminate\Database\Eloquent\Model;

class Categorie extends Model
{
    use HasFactory, AvecImage, Journalise;

    protected $table = 'categories';

    protected $fillable = ['nom', 'description'];

    public function produits()
    {
        return $this->hasMany(Produit::class);
    }
}
