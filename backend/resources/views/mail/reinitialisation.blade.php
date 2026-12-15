<x-mail::message>
# Nouveau mot de passe

Bonjour {{ $nom }},

Vous avez demandé à changer le mot de passe de votre compte GesStock.

<x-mail::button :url="$lien">
Choisir un nouveau mot de passe
</x-mail::button>

Ce lien est valable **{{ $minutes }} minutes** et ne sert qu'une fois.

Si vous n'avez rien demandé, ignorez cet e-mail : votre mot de passe ne change pas.

GesStock
</x-mail::message>
