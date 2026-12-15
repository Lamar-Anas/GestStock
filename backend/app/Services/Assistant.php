<?php

namespace App\Services;

use App\Models\Categorie;
use App\Models\Commande;
use App\Models\Fournisseur;
use App\Models\MouvementStock;
use App\Models\Produit;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Str;

/**
 * Assistant de GesStock, sans modèle d'IA : il reconnaît la question par mots-clés,
 * lit les données en respectant le rôle de celui qui demande et refuse ce qui sort du projet.
 */
class Assistant
{
    /** Mots qui montrent qu'une question parle de GesStock. */
    private const VOCABULAIRE = [
        'produit', 'article', 'stock', 'fournisseur', 'commande', 'commander', 'inventaire', 'marge', 'categorie',
        'alerte', 'rupture', 'seuil', 'vente', 'vendu', 'achat', 'prix', 'mouvement', 'entree', 'sortie', 'gesstock',
        'cloture', 'journal', 'comptabilite', 'livraison', 'magasin', 'utilisateur', 'role', 'image',
        'mot de passe', 'reception', 'quantite', 'valeur', 'chiffre', 'compte', 'export', 'imprimer', 'dormant',
    ];

    /** Mots trop vagues pour désigner un produit ou un fournisseur à eux seuls. */
    private const FAIBLES = [
        'des', 'les', 'avec', 'sans', 'pour', 'lot', 'boite', 'sachet', 'pieces', 'blanc', 'blanche', 'brillante',
        'simple', 'universel', 'grain', 'menage', 'distribution', 'sud', 'bleu', 'noir', 'rouge', 'vert', 'jaune', 'gris',
    ];

    /** Mots courants trop proches d'un mot-clé pour la tolérance aux fautes (« entre » n'est pas « entrée »). */
    private const COURANTS = ['entre', 'contre', 'comte', 'conte', 'monte', 'marche', 'sorte', 'porte', 'commande'];

    private const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];

    private string $texte = '';

    private array $mots = [];

    private User $user;

    public function __construct(private Comptabilite $comptabilite) {}

    /** @return array{type: string, reponse: string, liste: array, liens: array, suggestions: array} */
    public function repondre(string $question, User $user): array
    {
        $this->user = $user;
        $this->texte = $this->normaliser($question);
        $this->mots = $this->decouper($this->texte);

        return $this->comprendre() + ['type' => 'reponse', 'liste' => [], 'liens' => [], 'suggestions' => $this->suggestions()];
    }

    private function comprendre(): array
    {
        if (! $this->mots) {
            return $this->aide();
        }
        if (! array_diff($this->mots, ['bonjour', 'salut', 'bonsoir', 'merci', 'hello', 'coucou', 'ok', 'beaucoup', 'salam', 'bien'])) {
            return ['reponse' => $this->a('merci')
                ? 'Avec plaisir ! Posez-moi une autre question sur le stock quand vous voulez.'
                : "Bonjour {$this->user->name} ! Je réponds aux questions sur GesStock : le stock, les produits, les fournisseurs, les commandes et la comptabilité."];
        }
        if ($this->a('aide', 'help', 'que sais tu', 'que peux tu', 'tu sais faire', 'tu peux faire', 'quoi demander')) {
            return $this->aide();
        }
        if ($this->a('comment', 'c est quoi', 'qu est ce que', 'qu est ce qu', 'explique', 'oublie', 'perdu', 'procedure', 'etape', 'definition', 'signifie', 'pourquoi', 'difference')
            && ($guide = $this->guide())) {
            return $guide;
        }
        if ($this->a('qui peut', 'role', 'droit', 'permission', 'acces', 'autorise')) {
            return $this->roles();
        }

        if ($this->a('supprime', 'supprimer', 'efface', 'effacer', 'modifie', 'modifier', 'ajoute', 'ajouter', 'change', 'changer', 'cree', 'creer', 'enregistre', 'ignore')) {
            return ['type' => 'refus', 'reponse' => "Je ne peux rien modifier : je réponds seulement aux questions, en lecture. Pour ajouter, modifier ou supprimer, utilisez les pages de l'application selon vos droits (demandez-moi « comment ajouter un produit ? » par exemple)."];
        }

        $produit = $this->trouverProduit();

        if (! $produit && $this->a('chiffre d affaires', 'marge', 'benefice', 'rentabilite', 'resultat', 'rotation', 'perte', 'achats', 'depense', 'on a gagne', 'avons gagne', 'gain')) {
            return $this->indicateurs();
        }
        if ($this->a('commander', 'reapprovisionner', 'reapprovisionnement', 'reappro', 'acheter', 'proposition', 'manque', 'besoin')) {
            return $this->aCommander();
        }
        if ($this->a('commande', 'bon de commande')) {
            return $this->commandesEnCours();
        }
        if ($produit && $this->a('fournisseur', 'fournit', 'livre', 'qui vend', 'chez qui')) {
            return $this->fournisseurDuProduit($produit);
        }
        if ($produit) {
            return $this->a('prix', 'coute', 'tarif', 'vend a') && ! $this->a('stock', 'reste', 'quantite')
                ? $this->prix($produit) : $this->stockDuProduit($produit);
        }
        if ($this->a('rupture', 'epuise', 'plus de stock', 'zero', 'manquant')) {
            return $this->ruptures();
        }
        if ($this->a('alerte', 'faible', 'seuil', 'bientot', 'critique')) {
            return $this->alertes();
        }
        if ($this->a('dormant', 'invendu', 'pas vendu', 'ne se vend', 'ne se vendent', 'vendent pas', 'vend pas', 'immobilise', 'bouge pas')) {
            return $this->dormants();
        }
        if ($this->a('plus vendu', 'plus vendus', 'meilleur', 'top', 'vend le plus', 'populaire', 'marche le mieux')) {
            return $this->meilleuresVentes();
        }
        if ($this->a('mouvement', 'entree', 'sortie', 'aujourd hui', 'dernier', 'vente', 'vendu', 'livraison', 'reception')) {
            return $this->mouvements();
        }
        if ($this->a('valeur', 'vaut', 'valorisation')) {
            return $this->valeurStock();
        }
        if ($fournisseur = $this->trouverFournisseur()) {
            return $this->fiche($fournisseur);
        }
        if ($categorie = $this->trouverCategorie()) {
            return $this->produitsDe($categorie);
        }
        if ($this->a('fournisseur')) {
            return $this->fournisseurs();
        }
        if ($this->a('categorie', 'famille', 'rayon')) {
            return $this->categories();
        }
        if ($this->a('produit', 'article', 'catalogue', 'stock', 'reference')) {
            return $this->catalogue();
        }
        if ($this->a('utilisateur', 'compte', 'employe', 'personnel', 'magasinier', 'comptable', 'administrateur')) {
            return $this->utilisateurs();
        }

        return $this->a(...self::VOCABULAIRE)
            ? ['type' => 'incompris', 'reponse' => "Je n'ai pas compris votre question sur GesStock. Essayez une des questions proposées, ou reformulez avec un nom de produit, de fournisseur ou un mois."]
            : ['type' => 'hors_sujet', 'reponse' => "Cette question ne concerne pas GesStock. Je réponds seulement aux questions sur ce projet : le stock, les produits, les fournisseurs, les commandes, l'inventaire et la comptabilité."];
    }

    // ---------- Réponses ----------

    private function aide(): array
    {
        $liste = [
            'Le stock d’un produit : « Combien reste-t-il de pinceaux ? »',
            'Les ruptures et alertes : « Quels produits sont en rupture ? »',
            'Ce qu’il faut commander : « Que faut-il commander ? »',
            'Les mouvements : « Qu’est-ce qui est sorti aujourd’hui ? »',
            'Les fournisseurs : « Qui fournit le ruban téflon ? »',
            'L’utilisation : « Comment faire un inventaire ? »',
        ];
        if ($this->compta()) {
            $liste[] = 'La comptabilité : « Quelle est la marge d’octobre ? »';
        }

        return ['reponse' => 'Je connais seulement GesStock. Voici ce que vous pouvez me demander :', 'liste' => $liste];
    }

    private function indicateurs(): array
    {
        if (! $this->compta()) {
            return ['reponse' => "Les chiffres de vente et de marge sont réservés au comptable et à l'administrateur."];
        }
        [$debut, $fin, $libelle] = $this->periode('annee');
        $i = $this->comptabilite->rapport($debut, $fin)['indicateurs'];

        return [
            'reponse' => "Pour $libelle :",
            'liste' => [
                "Chiffre d'affaires : ".$this->dh($i['chiffre_affaires']),
                'Marge brute : '.$this->dh($i['marge']).($i['taux_marge'] !== null ? ' ('.$this->pc($i['taux_marge']).')' : ''),
                'Achats aux fournisseurs : '.$this->dh($i['achats']),
                'Pertes et casse : '.$this->dh($i['pertes']),
                'Valeur du stock en fin de période : '.$this->dh($i['valeur_fin']),
            ],
            'liens' => [['texte' => 'Ouvrir la comptabilité', 'url' => '/comptabilite']],
        ];
    }

    private function aCommander(): array
    {
        $produits = Produit::enAlerte()->orderBy('quantite_stock')->orderBy('nom')->get();
        if ($produits->isEmpty()) {
            return ['reponse' => 'Rien à commander : tous les produits sont au-dessus de leur seuil.'];
        }
        $enCours = Commande::where('statut', 'en_cours')->with('lignes')->get()->flatMap->lignes->pluck('produit_id')->all();
        $liste = $produits->map(function ($p) use ($enCours) {
            $quantite = max(1, 2 * $p->seuil_alerte - $p->quantite_stock);
            $fournisseur = $this->dernierFournisseur($p)?->nom;

            return "{$p->nom} : {$this->quantite($quantite, $p->unite)}"
                .($fournisseur ? " chez $fournisseur" : '').(in_array($p->id, $enCours) ? ' (déjà commandé)' : '');
        })->all();

        return [
            'reponse' => $this->compter(count($liste), 'produit').' sous le seuil. Pour revenir à deux fois le seuil :',
            'liste' => $liste,
            'liens' => [['texte' => 'Préparer les commandes', 'url' => '/commandes']],
        ];
    }

    private function commandesEnCours(): array
    {
        $commandes = Commande::where('statut', 'en_cours')->with(['fournisseur', 'lignes'])->orderBy('date_commande')->get();
        if ($commandes->isEmpty()) {
            return ['reponse' => 'Aucune commande fournisseur en cours.', 'liens' => [['texte' => 'Voir les commandes', 'url' => '/commandes']]];
        }

        return [
            'reponse' => $this->compter($commandes->count(), 'commande').' en attente de réception :',
            'liste' => $commandes->map(fn ($c) => $c->reference().' — '.$c->fournisseur->nom.', du '
                .CarbonImmutable::parse($c->date_commande)->format('d/m/Y').', '
                .$this->dh($c->lignes->sum(fn ($l) => $l->quantite * $l->prix_unitaire)))->all(),
            'liens' => [['texte' => 'Voir les commandes', 'url' => '/commandes']],
        ];
    }

    private function stockDuProduit(Produit $p): array
    {
        $etat = ['normal' => 'état normal', 'faible' => 'stock faible', 'rupture' => 'en rupture'][$p->etat()];

        return [
            'reponse' => "{$p->nom} ({$p->sku}) : {$this->quantite($p->quantite_stock, $p->unite)} en stock, $etat (seuil d'alerte : {$p->seuil_alerte}).",
            'liens' => [['texte' => 'Voir les produits', 'url' => '/produits']],
        ];
    }

    private function prix(Produit $p): array
    {
        return [
            'reponse' => "{$p->nom} : vendu {$this->dh($p->prix_vente)}, acheté {$this->dh($p->prix_achat)} (coût moyen actuel : {$this->dh($p->cout_moyen)}).",
            'liens' => [['texte' => 'Voir les produits', 'url' => '/produits']],
        ];
    }

    private function fournisseurDuProduit(Produit $p): array
    {
        $f = $this->dernierFournisseur($p);

        return $f
            ? ['reponse' => "{$p->nom} est livré par {$f->nom} (".($f->ville ?? 'ville non renseignée')."), téléphone {$f->telephone}.", 'liens' => [['texte' => 'Voir les fournisseurs', 'url' => '/fournisseurs']]]
            : ['reponse' => "Aucune livraison enregistrée pour {$p->nom} : je ne connais pas encore son fournisseur."];
    }

    private function ruptures(): array
    {
        $produits = Produit::where('quantite_stock', 0)->orderBy('nom')->get();

        return $produits->isEmpty()
            ? ['reponse' => 'Aucun produit en rupture.']
            : [
                'reponse' => $this->compter($produits->count(), 'produit').' en rupture :',
                'liste' => $produits->map(fn ($p) => "{$p->nom} ({$p->sku})")->all(),
                'liens' => [['texte' => 'Voir les alertes', 'url' => '/alertes']],
            ];
    }

    private function alertes(): array
    {
        $produits = Produit::enAlerte()->orderBy('quantite_stock')->orderBy('nom')->get();

        return $produits->isEmpty()
            ? ['reponse' => 'Aucune alerte : tous les produits sont au-dessus de leur seuil.']
            : [
                'reponse' => $this->compter($produits->count(), 'produit').' en alerte :',
                'liste' => $produits->map(fn ($p) => "{$p->nom} : {$this->quantite($p->quantite_stock, $p->unite)} (seuil {$p->seuil_alerte})")->all(),
                'liens' => [['texte' => 'Voir les alertes', 'url' => '/alertes']],
            ];
    }

    private function dormants(): array
    {
        $limite = today()->subDays(90)->toDateString();
        $actifs = MouvementStock::where('type', 'sortie')->where('date_mouvement', '>', $limite)->distinct()->pluck('produit_id');
        $produits = Produit::where('quantite_stock', '>', 0)->whereNotIn('id', $actifs)->orderBy('nom')->get();

        return $produits->isEmpty()
            ? ['reponse' => 'Aucun produit dormant : tout ce qui est en stock est sorti au moins une fois en 90 jours.']
            : [
                'reponse' => 'En stock mais sans aucune sortie depuis 90 jours :',
                'liste' => $produits->map(fn ($p) => "{$p->nom} : {$this->quantite($p->quantite_stock, $p->unite)}")->all(),
            ];
    }

    private function meilleuresVentes(): array
    {
        [$debut, $fin, $libelle] = $this->periode('mois');
        $ventes = MouvementStock::with('produit')->where('motif', 'vente')->whereBetween('date_mouvement', [$debut, $fin])
            ->get()->groupBy('produit_id')->map(fn ($l) => [$l->first()->produit, $l->sum('quantite')])
            ->sortByDesc(fn ($v) => $v[1])->take(5)->values();

        return $ventes->isEmpty()
            ? ['reponse' => "Aucune vente pour $libelle."]
            : [
                'reponse' => "Les produits les plus vendus pour $libelle :",
                'liste' => $ventes->map(fn ($v, $i) => ($i + 1).'. '.$v[0]->nom.' : '.$this->quantite($v[1], $v[0]->unite))->all(),
            ];
    }

    private function mouvements(): array
    {
        [$filtre, $nom] = match (true) {
            $this->a('vente', 'vendu') => [fn ($q) => $q->where('motif', 'vente'), 'vente'],
            $this->a('entree', 'reception', 'recu', 'livraison', 'livre', 'arrive') => [fn ($q) => $q->where('type', 'entree'), 'entrée'],
            $this->a('sortie', 'sorti') => [fn ($q) => $q->where('type', 'sortie'), 'sortie'],
            default => [fn ($q) => $q, null],
        };
        $periode = $this->periode($this->a('dernier', 'derniere', 'recent') ? 'aucune' : 'jour');
        $requete = MouvementStock::with('produit')->tap($filtre)->orderByDesc('date_mouvement')->orderByDesc('id');
        if (! $periode) {
            $mouvements = $requete->take(5)->get();
            $entete = $mouvements->isEmpty() ? 'Aucun mouvement enregistré.' : ($nom ? "Les dernières {$nom}s :" : 'Les derniers mouvements :');
        } else {
            [$debut, $fin, $libelle] = $periode;
            $mouvements = $requete->whereBetween('date_mouvement', [$debut, $fin])->get();
            $entete = $nom
                ? ($mouvements->isEmpty() ? "Aucune $nom pour $libelle." : ucfirst($this->compter($mouvements->count(), $nom, false))." pour $libelle".($mouvements->count() > 5 ? '. Les dernières :' : ' :'))
                : "Pour $libelle : ".$this->compter($mouvements->where('type', 'entree')->count(), 'entrée', false)
                    .' et '.$this->compter($mouvements->where('type', 'sortie')->count(), 'sortie', false).($mouvements->isEmpty() ? '.' : '. Les derniers :');
        }

        return [
            'reponse' => $entete,
            'liste' => $mouvements->take(5)->map(fn ($m) => ($m->type === 'entree' ? '+' : '−').$this->quantite($m->quantite, $m->produit->unite)
                ." {$m->produit->nom} ({$m->motif}), le ".CarbonImmutable::parse($m->date_mouvement)->format('d/m'))->all(),
            'liens' => [['texte' => 'Voir les mouvements', 'url' => '/mouvements']],
        ];
    }

    private function valeurStock(): array
    {
        $produits = Produit::all();

        return [
            'reponse' => 'Le stock vaut '.$this->dh($produits->sum(fn ($p) => $p->valeur()))
                .' au coût moyen pondéré, pour '.$produits->sum('quantite_stock').' unités et '.$produits->count().' produits.',
        ];
    }

    private function fiche(Fournisseur $f): array
    {
        $livraisons = $f->mouvements()->count();

        return [
            'reponse' => "{$f->nom}, ".($f->ville ?? 'ville non renseignée').' :',
            'liste' => array_values(array_filter([
                $f->contact ? "Contact : {$f->contact}" : null,
                "Téléphone : {$f->telephone}",
                $f->email ? "E-mail : {$f->email}" : null,
                $f->adresse ? "Adresse : {$f->adresse}" : null,
                $this->compter($livraisons, 'livraison enregistrée', false),
            ])),
            'liens' => [['texte' => 'Voir les fournisseurs', 'url' => '/fournisseurs']],
        ];
    }

    private function produitsDe(Categorie $c): array
    {
        $liste = $c->produits()->orderBy('nom')->get()->map(fn ($p) => "{$p->nom} : {$this->quantite($p->quantite_stock, $p->unite)}")->all();

        return [
            'reponse' => "Catégorie {$c->nom} :",
            'liste' => $liste ?: ['Aucun produit.'],
            'liens' => [['texte' => 'Voir les produits', 'url' => '/produits']],
        ];
    }

    private function fournisseurs(): array
    {
        return [
            'reponse' => $this->compter(Fournisseur::count(), 'fournisseur', false).' :',
            'liste' => Fournisseur::orderBy('nom')->get()->map(fn ($f) => "{$f->nom} — ".($f->ville ?? '?').", {$f->telephone}")->all(),
            'liens' => [['texte' => 'Voir les fournisseurs', 'url' => '/fournisseurs']],
        ];
    }

    private function categories(): array
    {
        return [
            'reponse' => 'Les catégories :',
            'liste' => Categorie::withCount('produits')->orderBy('nom')->get()
                ->map(fn ($c) => "{$c->nom} : ".$this->compter($c->produits_count, 'produit', false))->all(),
            'liens' => [['texte' => 'Voir les catégories', 'url' => '/categories']],
        ];
    }

    private function catalogue(): array
    {
        $etats = Produit::all()->countBy(fn ($p) => $p->etat());

        return [
            'reponse' => 'Le catalogue compte '.Produit::count().' produits : '.($etats['normal'] ?? 0).' en état normal, '
                .($etats['faible'] ?? 0).' en stock faible et '.($etats['rupture'] ?? 0).' en rupture. Donnez-moi un nom de produit pour avoir son stock.',
            'liens' => [['texte' => 'Voir les produits', 'url' => '/produits']],
        ];
    }

    private function utilisateurs(): array
    {
        if ($this->user->role !== 'admin') {
            return ['reponse' => "La liste des comptes est réservée à l'administrateur."];
        }
        $roles = User::where('actif', true)->get()->countBy('role');

        return [
            'reponse' => 'Comptes actifs : '.$this->compter($roles['admin'] ?? 0, 'administrateur', false).', '
                .$this->compter($roles['magasinier'] ?? 0, 'magasinier', false).' et '.$this->compter($roles['comptable'] ?? 0, 'comptable', false).'.',
            'liens' => [['texte' => 'Gérer les utilisateurs', 'url' => '/utilisateurs']],
        ];
    }

    private function roles(): array
    {
        return [
            'reponse' => 'Les trois rôles de GesStock :',
            'liste' => [
                'Administrateur : tout, y compris les fiches, les images, les comptes, les commandes, le journal et la réouverture d’un mois.',
                'Magasinier : entrées, sorties, inventaire et réception des commandes ; consultation du reste.',
                'Comptable : comptabilité et clôture du mois ; consultation du reste, sans jamais modifier le stock.',
            ],
        ];
    }

    /** Questions « comment… » et « c'est quoi… » sur l'utilisation de l'application. */
    private function guide(): ?array
    {
        $guides = [
            [['cout moyen', 'cmp', 'pondere'], 'Le coût moyen pondéré : à chaque entrée, le coût du produit devient (stock × ancien coût + quantité reçue × prix d’achat) ÷ nouveau stock. La valeur du stock et la marge utilisent ce coût.', null],
            [['abc'], 'Le classement ABC trie les produits par valeur consommée : A = les 80 % premiers, B = les 15 % suivants, C = le reste. On surveille d’abord les A.', '/comptabilite'],
            [['dormant'], 'Un produit dormant est en stock mais n’est sorti aucune fois depuis 90 jours : de l’argent immobilisé.', '/comptabilite'],
            [['rotation'], 'La rotation dit combien de fois le stock moyen a été consommé sur la période ; la couverture, combien de jours le stock actuel durerait.', '/comptabilite'],
            [['marge'], 'La marge brute = chiffre d’affaires des ventes − leur coût au coût moyen pondéré.', '/comptabilite'],
            [['inventaire'], 'Inventaire : menu Inventaire → saisissez la quantité comptée de chaque produit (le brouillon est gardé) → « Valider l’inventaire ». Les écarts deviennent des corrections de stock.', '/inventaire'],
            [['cloture', 'cloturer'], 'Clôture : menu Clôtures → « Clôturer le mois ». La valeur du stock est figée et plus aucun mouvement ne peut être daté dans ce mois. Seul l’administrateur peut rouvrir le dernier mois.', '/clotures'],
            [['mot de passe', 'oublie'], 'Mot de passe oublié : sur l’écran de connexion, « Mot de passe oublié ? » → votre e-mail → un lien valable 60 minutes arrive par e-mail.', null],
            [['image', 'photo', 'logo'], 'Image : l’administrateur ouvre « Modifier » sur la fiche → « Choisir une image » (JPG, PNG ou WebP, 2 Mo au plus) → « Enregistrer ».', '/produits'],
            [['export', 'csv', 'excel'], 'Export : bouton « Exporter en CSV » sur les pages Produits, Mouvements et Comptabilité ; le fichier s’ouvre dans Excel.', null],
            [['imprimer', 'impression', 'bon de livraison'], 'Impression : « Imprimer l’état » (Produits), « Imprimer BL » (Mouvements), « Imprimer » (Commandes et Clôtures), « Imprimer la valorisation » (Comptabilité).', null],
            [['sombre', 'theme'], 'Mode sombre : le bouton lune en bas du menu, à gauche de « Se déconnecter ».', null],
            [['commande', 'commander'], 'Commandes : menu Commandes → les produits sous le seuil sont proposés → choisissez fournisseur et quantités → « Créer les commandes ». À l’arrivée, « Réceptionner » ajoute le stock.', '/commandes'],
            [['entree', 'sortie', 'mouvement', 'vente', 'livraison'], 'Mouvement : menu Mouvements → « Entrée » ou « Sortie » → produit, quantité, date (et fournisseur, prix ou motif) → « Enregistrer l’opération ». Un mouvement validé ne se modifie plus.', '/mouvements'],
            [['ajouter', 'creer', 'nouveau'], 'Ajouter une fiche : l’administrateur clique « Ajouter » en haut de la page Produits, Catégories, Fournisseurs ou Utilisateurs, remplit le formulaire puis « Enregistrer ».', '/produits'],
            [['alerte', 'seuil', 'rupture'], 'Alerte : un produit est en alerte quand son stock atteint son seuil ou passe en dessous ; à zéro il est en rupture et un e-mail part aux administrateurs.', '/alertes'],
        ];
        foreach ($guides as [$cles, $texte, $url]) {
            if ($this->a(...$cles)) {
                $permise = $url && (! in_array($url, ['/comptabilite', '/clotures']) || $this->compta());

                return ['reponse' => $texte, 'liens' => $permise ? [['texte' => 'Ouvrir la page', 'url' => $url]] : []];
            }
        }

        return null;
    }

    // ---------- Compréhension ----------

    private function normaliser(string $texte): string
    {
        $texte = Str::lower(Str::ascii(mb_substr($texte, 0, 300)));

        return trim(preg_replace('/[^a-z0-9]+/', ' ', $texte));
    }

    private function decouper(string $texte): array
    {
        return $texte === '' ? [] : explode(' ', $texte);
    }

    private function singulier(string $mot): string
    {
        return strlen($mot) > 3 ? preg_replace('/(s|x)$/', '', $mot) : $mot;
    }

    /** Le mot est-il dans la question, au pluriel près ou à une faute de frappe près ? */
    private function contientMot(string $cle, int $tolerance = 5): bool
    {
        $cle = $this->singulier($cle);
        foreach ($this->mots as $mot) {
            $mot = $this->singulier($mot);
            if ($mot === $cle || (strlen($cle) >= $tolerance && ! in_array($mot, self::COURANTS) && abs(strlen($mot) - strlen($cle)) <= 1 && levenshtein($mot, $cle) <= 1)) {
                return true;
            }
        }

        return false;
    }

    /** Un des mots ou une des expressions est-il dans la question ? */
    private function a(string ...$cles): bool
    {
        foreach ($cles as $cle) {
            if (str_contains($cle, ' ') ? str_contains(" {$this->texte} ", " $cle ") : $this->contientMot($cle)) {
                return true;
            }
        }

        return false;
    }

    /**
     * L'élément dont le nom correspond le mieux à la question. Il faut au moins le premier mot du nom
     * ou un mot précis de 4 lettres ou plus : « bleu » seul ne désigne pas le stylo. La faute de frappe
     * n'est tolérée que sur les mots de 7 lettres ou plus : « bulles » ne désigne pas le stylo « bille ».
     */
    private function meilleur(iterable $elements, callable $nom, ?callable $code = null): mixed
    {
        $choix = null;
        $score = 0;
        foreach ($elements as $element) {
            if ($code && str_contains(" {$this->texte} ", ' '.$this->normaliser($code($element)).' ')) {
                return $element;
            }
            $s = 0;
            $fort = false;
            foreach ($this->decouper($this->normaliser($nom($element))) as $i => $mot) {
                if (strlen($mot) < 3 || in_array($mot, self::FAIBLES) || ctype_digit($mot) || ! $this->contientMot($mot, 7)) {
                    continue;
                }
                $s++;
                $fort = $fort || $i === 0 || strlen($mot) >= 4;
            }
            if ($fort && $s > $score) {
                [$choix, $score] = [$element, $s];
            }
        }

        return $choix;
    }

    private function trouverProduit(): ?Produit
    {
        return $this->meilleur(Produit::orderBy('id')->get(), fn ($p) => $p->nom, fn ($p) => $p->sku);
    }

    private function trouverFournisseur(): ?Fournisseur
    {
        return $this->meilleur(Fournisseur::orderBy('id')->get(), fn ($f) => $f->nom);
    }

    private function trouverCategorie(): ?Categorie
    {
        return Categorie::orderBy('id')->get()->first(fn ($c) => $this->contientMot($this->normaliser($c->nom)));
    }

    /** Période demandée : un mois nommé, ce mois, le mois dernier, la semaine, l'année ou aujourd'hui. */
    private function periode(string $defaut): ?array
    {
        $aujourdhui = CarbonImmutable::today();
        foreach (self::MOIS as $i => $mois) {
            if (in_array($mois, $this->mots)) {
                $annee = $i + 1 > $aujourdhui->month ? $aujourdhui->year - 1 : $aujourdhui->year;
                $debut = CarbonImmutable::create($annee, $i + 1, 1);

                return [$debut->toDateString(), $debut->endOfMonth()->min($aujourdhui)->toDateString(), $this->libelleMois($debut)];
            }
        }
        $choix = match (true) {
            $this->a('aujourd hui', 'ce jour') => 'jour',
            $this->a('hier') => 'hier',
            $this->a('mois dernier', 'mois precedent') => 'mois_dernier',
            $this->a('semaine') => 'semaine',
            $this->a('ce mois', 'mois en cours', 'mensuel', 'mois') => 'mois',
            $this->a('annee', 'annuel', 'an') => 'annee',
            default => $defaut,
        };
        if ($choix === 'aucune') {
            return null;
        }
        $precedent = $aujourdhui->subMonthNoOverflow();

        return match ($choix) {
            'jour' => [$aujourdhui->toDateString(), $aujourdhui->toDateString(), "aujourd'hui"],
            'hier' => [$aujourdhui->subDay()->toDateString(), $aujourdhui->subDay()->toDateString(), 'hier'],
            'semaine' => [$aujourdhui->subDays(6)->toDateString(), $aujourdhui->toDateString(), 'les 7 derniers jours'],
            'mois_dernier' => [$precedent->startOfMonth()->toDateString(), $precedent->endOfMonth()->toDateString(), $this->libelleMois($precedent)],
            'mois' => [$aujourdhui->startOfMonth()->toDateString(), $aujourdhui->toDateString(), $this->libelleMois($aujourdhui).' (jusqu’à aujourd’hui)'],
            default => [$aujourdhui->startOfYear()->toDateString(), $aujourdhui->toDateString(), "l'année {$aujourdhui->year} (jusqu’à aujourd’hui)"],
        };
    }

    // ---------- Outils ----------

    private function compta(): bool
    {
        return in_array($this->user->role, ['admin', 'comptable']);
    }

    private function dernierFournisseur(Produit $p): ?Fournisseur
    {
        return $p->mouvements()->whereNotNull('fournisseur_id')->latest('id')->first()?->fournisseur;
    }

    private function suggestions(): array
    {
        return match ($this->user->role) {
            'comptable' => ['Quelle est la marge de ce mois ?', "Chiffre d'affaires de l'année", 'Valeur du stock', 'Produits dormants'],
            'magasinier' => ['Produits en rupture', 'Que faut-il commander ?', "Mouvements d'aujourd'hui", 'Comment faire un inventaire ?'],
            default => ['Produits en rupture', 'Que faut-il commander ?', 'Quelle est la marge de ce mois ?', 'Commandes en cours'],
        };
    }

    private function libelleMois(CarbonImmutable $date): string
    {
        return ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'][$date->month - 1].' '.$date->year;
    }

    /** « 1 produit est », « 3 produits sont », ou sans verbe : « 3 sorties ». */
    private function compter(int $n, string $nom, bool $verbe = true): string
    {
        $mots = explode(' ', $nom);
        $texte = $n.' '.implode(' ', $n > 1 ? array_map(fn ($m) => $this->pluriel($m), $mots) : $mots);

        return $verbe ? $texte.($n > 1 ? ' sont' : ' est') : $texte;
    }

    private function dh(float|int|string|null $valeur): string
    {
        return number_format((float) $valeur, 2, ',', ' ').' DH';
    }

    private function pc(float $valeur): string
    {
        return str_replace('.', ',', (string) $valeur).' %';
    }

    private function quantite(int $n, string $unite): string
    {
        return "$n ".($n > 1 ? $this->pluriel($unite) : $unite);
    }

    private function pluriel(string $mot): string
    {
        return match (true) {
            (bool) preg_match('/[sx]$/', $mot) => $mot,
            str_ends_with($mot, 'eau') => $mot.'x',
            default => $mot.'s',
        };
    }
}
