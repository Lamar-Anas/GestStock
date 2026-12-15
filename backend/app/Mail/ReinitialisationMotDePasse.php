<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class ReinitialisationMotDePasse extends Mailable
{
    public function __construct(public string $nom, public string $lien, public int $minutes) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'GesStock : choisir un nouveau mot de passe');
    }

    public function content(): Content
    {
        return new Content(markdown: 'mail.reinitialisation');
    }
}
