<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Concerns\AvecImage;
use App\Models\Concerns\Journalise;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, AvecImage, Journalise, Notifiable;

    public const ROLES = ['admin', 'magasinier', 'comptable'];

    public function nonJournalises(): array
    {
        return ['derniere_connexion'];
    }

    protected $fillable = ['name', 'email', 'password', 'role', 'actif'];

    protected $hidden = ['password'];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'actif' => 'boolean',
            'derniere_connexion' => 'datetime',
        ];
    }

    public function mouvements()
    {
        return $this->hasMany(MouvementStock::class);
    }
}
