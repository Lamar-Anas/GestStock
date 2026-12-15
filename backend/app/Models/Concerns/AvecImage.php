<?php

namespace App\Models\Concerns;

use Illuminate\Support\Facades\Storage;

/** Image facultative de la fiche, enregistrée sur le disque « public » et servie par l'API. */
trait AvecImage
{
    protected static function bootAvecImage(): void
    {
        static::deleted(function ($modele) {
            if ($modele->image) {
                Storage::disk('public')->delete($modele->image);
            }
        });
    }

    public function imageUrl(): ?string
    {
        return $this->image ? url('api/images/'.$this->image) : null;
    }
}
