<?php

return [
    'required' => 'Le champ :attribute est obligatoire.',
    'prohibited' => "Le champ :attribute n'est pas autorisé pour ce mouvement.",
    'string' => 'Le champ :attribute doit être un texte.',
    'integer' => 'Le champ :attribute doit être un nombre entier.',
    'numeric' => 'Le champ :attribute doit être un nombre.',
    'boolean' => 'Le champ :attribute doit être vrai ou faux.',
    'email' => "L'adresse e-mail n'est pas valide.",
    'regex' => "Le format du champ :attribute n'est pas valide.",
    'in' => "La valeur du champ :attribute n'est pas valide.",
    'exists' => "La valeur choisie pour :attribute n'existe pas.",
    'unique' => 'Cette valeur est déjà utilisée pour :attribute.',
    'date_format' => "La date n'est pas valide.",
    'before_or_equal' => "Le champ :attribute doit être une date antérieure ou égale à aujourd'hui.",
    'min' => [
        'numeric' => 'Le champ :attribute doit être supérieur ou égal à :min.',
        'string' => 'Le champ :attribute doit contenir au moins :min caractères.',
    ],
    'max' => [
        'numeric' => 'Le champ :attribute ne peut pas dépasser :max.',
        'string' => 'Le champ :attribute ne peut pas dépasser :max caractères.',
    ],
    'attributes' => [
        'sku' => 'référence', 'name' => 'nom', 'password' => 'mot de passe', 'email' => 'e-mail',
        'categorie_id' => 'catégorie', 'produit_id' => 'produit', 'fournisseur_id' => 'fournisseur',
        'quantite' => 'quantité', 'prix_achat' => "prix d'achat", 'prix_vente' => 'prix de vente',
        'seuil_alerte' => "seuil d'alerte", 'stock_initial' => 'stock initial', 'unite' => 'unité',
        'telephone' => 'téléphone', 'date_mouvement' => 'date', 'reference_bon' => 'bon de livraison',
        'role' => 'rôle', 'precision' => 'précision',
    ],
];
