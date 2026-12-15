import useApi from '../api/useApi'
import BoutonExport from '../components/BoutonExport'
import EtatStock from '../components/EtatStock'
import { Vignette } from '../components/Image'
import PageFiches from '../components/PageFiches'
import { BadgeEtat, Niveau, Pastille } from '../components/ui'
import { useAuth } from '../context/useAuth'
import { accorder, avecUnite, dirhams } from '../format'

const ETATS = [['', 'Tous les états'], ['normal', 'Normal'], ['faible', 'Stock faible'], ['rupture', 'Rupture']]

/** Carte d'un produit, à la manière d'une vitrine : fournisseur, grande image, nom, prix, stock et actions. */
function CarteProduit({ produit: p, boutons }) {
  return (
    <article className="flex w-full flex-col overflow-hidden rounded-2xl border border-trait bg-surface shadow-xs transition-shadow hover:shadow-md">
      <div className="flex items-center justify-between gap-2 px-4 py-2.5">
        <p className="truncate text-sm font-semibold" title="Dernier fournisseur">{p.fournisseur ?? 'Sans fournisseur'}</p>
        <BadgeEtat etat={p.etat} />
      </div>
      <div className="relative mx-3 grid aspect-[4/3] place-items-center overflow-hidden rounded-xl bg-fond">
        {p.image_url
          ? <img src={p.image_url} alt="" loading="lazy" className="size-full object-contain p-3" />
          : <Vignette nom={p.nom} taille="size-20" />}
        <span className="absolute top-2 left-2 rounded-full bg-surface/90 px-2.5 py-0.5 text-xs font-medium shadow-xs">{p.categorie}</span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div>
          <p className="text-xs text-doux">{p.sku}</p>
          <h3 className="font-semibold leading-snug">{p.nom}</h3>
        </div>
        <p className="text-xl font-bold text-marque tabular-nums">
          {dirhams(p.prix_vente)} <span className="text-xs font-normal text-doux">/ {p.unite}</span>
        </p>
        <p className="text-xs text-doux">Achat : {dirhams(p.prix_achat)} • coût moyen : {dirhams(p.cout_moyen)}</p>
        <div className="flex items-end justify-between gap-3 rounded-lg bg-fond px-3 py-2 text-sm">
          <Niveau produit={p} />
          <span className="text-xs text-doux">seuil {p.seuil_alerte}</span>
        </div>
        {p.description && <p className="line-clamp-2 text-sm text-doux">{p.description}</p>}
        {boutons && <div className="mt-auto pt-2 [&_.bouton-petit]:flex-1 [&>div]:flex-nowrap">{boutons}</div>}
      </div>
    </article>
  )
}

/** Catégories en pastilles avec leur image, comme une vitrine. */
function PastillesCategories({ categories, valeur, onChoisir }) {
  const choix = [{ id: '', nom: 'Toutes' }, ...categories]
  return (
    <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Catégorie">
      {choix.map((c) => {
        const actif = String(valeur ?? '') === String(c.id)
        return (
          <button key={c.id} type="button" aria-pressed={actif} onClick={() => onChoisir(c.id)}
            className={`flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-3 py-1 text-sm font-medium transition-colors ${
              actif ? 'border-marque bg-marque text-white' : 'border-trait bg-surface hover:border-marque hover:text-marque'}`}>
            {c.id !== '' && <Vignette src={c.image_url} nom={c.nom} taille="size-6" rond />}
            {c.nom}
          </button>
        )
      })}
    </div>
  )
}

export default function Produits() {
  const { rafraichirAlertes } = useAuth()
  const listeCategories = useApi('/categories', { tous: 1 }).donnees?.data ?? []
  const listeFournisseurs = useApi('/fournisseurs', { tous: 1 }).donnees?.data ?? []
  const categories = listeCategories.map((c) => [c.id, c.nom])
  const fournisseurs = listeFournisseurs.map((f) => [f.id, f.nom])

  return (
    <PageFiches
      titre="Gestion des produits"
      sousTitre="Catalogue des articles, prix et niveaux de stock"
      url="/produits"
      image={{}}
      recherche="Rechercher un produit"
      libelles={{ ajouter: 'Ajouter un produit', enregistre: 'Produit enregistré.', supprime: 'Produit supprimé.', vide: 'Aucun produit trouvé.' }}
      apresChangement={rafraichirAlertes}
      carte={(p, outils, boutons) => <CarteProduit produit={p} boutons={boutons} />}
      haut={({ params, filtrer }) => (
        <PastillesCategories categories={listeCategories} valeur={params.categorie_id} onChoisir={(id) => filtrer('categorie_id', id)} />
      )}
      outilsEntete={({ params, echouer }) => (
        <>
          <EtatStock filtres={params} onErreur={echouer} />
          <BoutonExport url="/produits/export" nom="produits" filtres={params} onErreur={echouer} />
        </>
      )}
      barre={({ donnees, params, filtrer }) => (
        <>
          {[
            ['etat', 'État du stock', ETATS],
            ['fournisseur_id', 'Fournisseur', [['', 'Tous les fournisseurs'], ...fournisseurs]],
          ].map(([nom, label, options]) => (
            <select key={nom} className="champ sm:!w-52" aria-label={label} value={params[nom] ?? ''} onChange={(e) => filtrer(nom, e.target.value)}>
              {options.map(([valeur, texte]) => <option key={valeur} value={valeur}>{texte}</option>)}
            </select>
          ))}
          {donnees && (
            <p className="flex flex-wrap items-center gap-2 text-sm xl:ml-auto">
              Total : {accorder(donnees.stats.total, 'produit')}
              <Pastille ton="vert">{donnees.stats.normal} {donnees.stats.normal > 1 ? 'normaux' : 'normal'}</Pastille>
              <Pastille ton="ambre">{accorder(donnees.stats.faible, 'faible')}</Pastille>
              <Pastille ton="rouge">{accorder(donnees.stats.rupture, 'rupture')}</Pastille>
            </p>
          )}
        </>
      )}
      colonnes={[
        ['Référence', (p) => p.sku, 'whitespace-nowrap'],
        ['Produit', (p) => (
          <div className="flex items-center gap-3">
            <Vignette src={p.image_url} nom={p.nom} taille="size-11" />
            <p className="min-w-36"><strong className="font-semibold">{p.nom}</strong> <span className="block text-xs text-doux">{p.categorie} • {p.unite}</span></p>
          </div>
        )],
        ["Prix d'achat", (p) => <>{dirhams(p.prix_achat)}<span className="block text-xs text-doux">moyen : {dirhams(p.cout_moyen)}</span></>, 'nombre'],
        ['Prix de vente', (p) => dirhams(p.prix_vente), 'nombre'],
        ['Stock actuel', (p) => avecUnite(p.quantite_stock, p.unite), 'nombre font-semibold'],
        ["Seuil d'alerte", (p) => p.seuil_alerte, 'nombre'],
        ['État', (p) => <BadgeEtat etat={p.etat} />],
      ]}
      champs={(produit) => [
        { name: 'sku', label: 'Référence', required: true },
        { name: 'nom', label: 'Nom', required: true },
        { name: 'categorie_id', label: 'Catégorie', required: true, options: [['', 'Choisir…'], ...categories] },
        { name: 'unite', label: 'Unité', required: true, defaut: 'pièce' },
        { name: 'prix_achat', label: "Prix d'achat (DH)", type: 'number', min: 0, step: '0.01', required: true },
        { name: 'prix_vente', label: 'Prix de vente (DH)', type: 'number', min: 0, step: '0.01', required: true },
        { name: 'seuil_alerte', label: "Seuil d'alerte", type: 'number', min: 0, required: true, defaut: 5 },
        // Après la création, le stock ne change que par un mouvement (RG-05).
        ...(produit ? [] : [{ name: 'stock_initial', label: 'Stock initial', type: 'number', min: 0, defaut: 0 }]),
        { name: 'description', label: 'Description', large: true },
      ]}
    />
  )
}
