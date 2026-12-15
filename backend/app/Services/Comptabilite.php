<?php

namespace App\Services;

use App\Models\Commande;
use App\Models\MouvementStock;
use App\Models\Produit;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;

/**
 * Indicateurs du comptable, calculés à partir des mouvements :
 * - coût d'un mouvement = quantité × coût unitaire enregistré (coût moyen pour une sortie) ;
 * - chiffre d'affaires = quantité × prix de vente, pour les sorties « vente ».
 */
class Comptabilite
{
    private const SEUIL_DORMANT = 90; // jours sans sortie

    /** Quantité et coût moyen de chaque produit à la fin d'une journée, en rejouant les mouvements dans leur ordre d'enregistrement. */
    public function stockAu(string $date): Collection
    {
        $etat = [];
        MouvementStock::where('date_mouvement', '<=', $date)->orderBy('id')
            ->select(['produit_id', 'type', 'quantite', 'prix_unitaire'])
            ->lazy()->each(function ($m) use (&$etat) {
                [$q, $c] = $etat[$m->produit_id] ?? [0, 0.0];
                if ($m->type === 'entree') {
                    $c = ($q * $c + $m->quantite * $m->prix_unitaire) / ($q + $m->quantite);
                    $q += $m->quantite;
                } else {
                    $q -= $m->quantite;
                }
                $etat[$m->produit_id] = [$q, $c];
            });

        return Produit::orderBy('nom')->get(['id', 'sku', 'nom', 'unite', 'categorie_id'])
            ->map(function ($p) use ($etat) {
                [$q, $c] = $etat[$p->id] ?? [0, 0.0];

                return [
                    'produit_id' => $p->id, 'sku' => $p->sku, 'nom' => $p->nom, 'unite' => $p->unite,
                    'categorie_id' => $p->categorie_id, 'quantite' => $q,
                    'cout_moyen' => round($c, 2), 'valeur' => round($q * $c, 2),
                ];
            });
    }

    public function rapport(string $debut, string $fin): array
    {
        $mouvements = MouvementStock::with(['produit.categorie', 'fournisseur'])
            ->whereBetween('date_mouvement', [$debut, $fin])->get()
            ->map(fn ($m) => $m->setAttribute('cout', $m->quantite * $m->prix_unitaire)
                ->setAttribute('ca', $m->prix_vente === null ? 0 : $m->quantite * $m->prix_vente)
                ->setAttribute('famille', $this->famille($m)));

        $ventes = $mouvements->where('famille', 'vente');
        $ca = $ventes->sum('ca');
        $coutVentes = $ventes->sum('cout');
        $consommation = $mouvements->whereIn('famille', ['vente', 'usage', 'perte'])->sum('cout');

        $stockDebut = $this->stockAu(CarbonImmutable::parse($debut)->subDay()->toDateString());
        $stockFin = $this->stockAu($fin);
        $valeurDebut = $stockDebut->sum('valeur');
        $valeurFin = $stockFin->sum('valeur');
        $jours = CarbonImmutable::parse($debut)->diffInDays(CarbonImmutable::parse($fin)) + 1;
        $stockMoyen = ($valeurDebut + $valeurFin) / 2;

        return [
            'periode' => ['debut' => $debut, 'fin' => $fin, 'jours' => $jours],
            'indicateurs' => [
                'valeur_debut' => round($valeurDebut, 2),
                'valeur_fin' => round($valeurFin, 2),
                'achats' => round($mouvements->where('famille', 'achat')->sum('cout'), 2),
                'chiffre_affaires' => round($ca, 2),
                'cout_ventes' => round($coutVentes, 2),
                'marge' => round($ca - $coutVentes, 2),
                'taux_marge' => $ca > 0 ? round(($ca - $coutVentes) / $ca * 100, 1) : null,
                'usage_interne' => round($mouvements->where('famille', 'usage')->sum('cout'), 2),
                'pertes' => round($mouvements->where('famille', 'perte')->sum('cout'), 2),
                'ecarts_inventaire' => round($mouvements->where('famille', 'correction')
                    ->sum(fn ($m) => $m->type === 'entree' ? $m->cout : -$m->cout), 2),
                // Combien de fois le stock moyen a été consommé, et combien de jours le stock actuel durerait.
                'rotation' => $stockMoyen > 0 ? round($consommation / $stockMoyen, 2) : null,
                'couverture_jours' => $consommation > 0 ? (int) round($valeurFin / ($consommation / $jours)) : null,
                'commandes_en_cours' => round(Commande::where('statut', 'en_cours')->with('lignes')->get()
                    ->sum(fn ($c) => $c->lignes->sum(fn ($l) => $l->quantite * $l->prix_unitaire)), 2),
            ],
            'par_mois' => $this->parMois($mouvements, $debut, $fin),
            'par_categorie' => $this->parCategorie($mouvements, $stockFin),
            'par_fournisseur' => $mouvements->where('famille', 'achat')->whereNotNull('fournisseur_id')
                ->groupBy('fournisseur_id')->map(fn ($lignes) => [
                    'nom' => $lignes->first()->fournisseur->nom,
                    'livraisons' => $lignes->count(),
                    'achats' => round($lignes->sum('cout'), 2),
                ])->sortByDesc('achats')->values(),
            'produits' => $this->parProduit($mouvements, $stockFin),
        ];
    }

    private function famille(MouvementStock $m): string
    {
        return match (true) {
            str_starts_with($m->motif, 'correction') => 'correction',
            $m->type === 'entree' => 'achat',
            $m->motif === 'vente' => 'vente',
            $m->motif === 'usage interne' => 'usage',
            default => 'perte',
        };
    }

    private function parMois(Collection $mouvements, string $debut, string $fin): array
    {
        $groupes = $mouvements->groupBy(fn ($m) => substr($m->date_mouvement, 0, 7));
        $mois = [];
        for ($d = CarbonImmutable::parse($debut)->startOfMonth(); $d->toDateString() <= $fin; $d = $d->addMonth()) {
            $lignes = $groupes[$d->format('Y-m')] ?? collect();
            $ventes = $lignes->where('famille', 'vente');
            $mois[] = [
                'mois' => $d->format('Y-m'),
                'achats' => round($lignes->where('famille', 'achat')->sum('cout'), 2),
                'chiffre_affaires' => round($ventes->sum('ca'), 2),
                'marge' => round($ventes->sum('ca') - $ventes->sum('cout'), 2),
            ];
        }

        return $mois;
    }

    private function parCategorie(Collection $mouvements, Collection $stockFin): Collection
    {
        $produits = Produit::with('categorie')->get()->keyBy('id');
        $valeurs = $stockFin->groupBy(fn ($l) => $produits[$l['produit_id']]->categorie->nom)->map->sum('valeur');
        $ventes = $mouvements->where('famille', 'vente')->groupBy(fn ($m) => $m->produit->categorie->nom);

        return $valeurs->map(fn ($valeur, $nom) => [
            'nom' => $nom,
            'valeur_stock' => round($valeur, 2),
            'chiffre_affaires' => round(($ventes[$nom] ?? collect())->sum('ca'), 2),
            'marge' => round(($ventes[$nom] ?? collect())->sum(fn ($m) => $m->ca - $m->cout), 2),
        ])->sortByDesc('valeur_stock')->values();
    }

    /** Une ligne par produit, avec sa classe ABC sur la valeur consommée (80 % / 15 % / 5 %). */
    private function parProduit(Collection $mouvements, Collection $stockFin): Collection
    {
        $parProduit = $mouvements->groupBy('produit_id');
        $dernieres = MouvementStock::where('type', 'sortie')->where('motif', 'not like', 'correction%')
            ->selectRaw('produit_id, MAX(date_mouvement) as derniere')->groupBy('produit_id')->pluck('derniere', 'produit_id');
        $limiteDormant = today()->subDays(self::SEUIL_DORMANT)->toDateString();

        $lignes = $stockFin->map(function ($l) use ($parProduit, $dernieres, $limiteDormant) {
            $m = $parProduit[$l['produit_id']] ?? collect();
            $ventes = $m->where('famille', 'vente');
            $ca = $ventes->sum('ca');
            $marge = $ca - $ventes->sum('cout');
            $derniere = $dernieres[$l['produit_id']] ?? null;

            return [...$l,
                'quantite_vendue' => $ventes->sum('quantite'),
                'chiffre_affaires' => round($ca, 2),
                'marge' => round($marge, 2),
                'taux_marge' => $ca > 0 ? round($marge / $ca * 100, 1) : null,
                'consommation' => round($m->whereIn('famille', ['vente', 'usage', 'perte'])->sum('cout'), 2),
                'derniere_sortie' => $derniere,
                'dormant' => $l['quantite'] > 0 && (! $derniere || $derniere < $limiteDormant),
            ];
        })->sortByDesc('consommation')->values();

        $total = $lignes->sum('consommation');
        $cumul = 0;

        return $lignes->map(function ($l) use ($total, &$cumul) {
            $part = $total > 0 ? $cumul / $total : 1;
            $cumul += $l['consommation'];
            $l['classe'] = $l['consommation'] <= 0 ? 'C' : ($part < 0.8 ? 'A' : ($part < 0.95 ? 'B' : 'C'));

            return $l;
        });
    }
}
