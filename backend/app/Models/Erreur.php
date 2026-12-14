<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Erreur extends Model
{
    protected $guarded = ['id'];

    protected $attributes = ['occurrences' => 0];

    protected $casts = ['resolue' => 'boolean', 'occurrences' => 'integer', 'derniere_fois' => 'datetime'];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
