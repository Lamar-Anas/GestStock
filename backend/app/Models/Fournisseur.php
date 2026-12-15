<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Concerns\AvecImage;
use App\Models\Concerns\Journalise;
use Illuminate\Database\Eloquent\Model;

class Fournisseur extends Model
{
    use HasFactory, AvecImage, Journalise;

    protected $fillable = ['nom', 'contact', 'telephone', 'email', 'adresse', 'ville'];

    public function mouvements()
    {
        return $this->hasMany(MouvementStock::class);
    }
}
