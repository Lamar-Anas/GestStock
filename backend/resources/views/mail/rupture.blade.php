<x-mail::message>
# Rupture de stock

Le stock vient de tomber à zéro pour :

@foreach ($produits as $produit)
- **{{ $produit->nom }}** ({{ $produit->sku }}), seuil d'alerte : {{ $produit->seuil_alerte }}
@endforeach

<x-mail::button :url="$lien">
Voir les alertes
</x-mail::button>

GesStock
</x-mail::message>
