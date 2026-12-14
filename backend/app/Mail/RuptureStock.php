<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Support\Collection;

class RuptureStock extends Mailable
{
    public function __construct(public Collection $produits) {}

    public function envelope(): Envelope
    {
        $nombre = $this->produits->count();

        return new Envelope(subject: $nombre === 1
            ? "Rupture de stock : {$this->produits->first()->nom}"
            : "Rupture de stock : $nombre produits");
    }

    public function content(): Content
    {
        return new Content(markdown: 'mail.rupture', with: [
            'lien' => config('cors.allowed_origins')[0].'/alertes',
        ]);
    }
}
