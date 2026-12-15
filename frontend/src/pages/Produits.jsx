import useApi from '../api/useApi'
import BoutonExport from '../components/BoutonExport'
import EtatStock from '../components/EtatStock'
import { Vignette } from '../components/Image'
import PageFiches from '../components/PageFiches'
import { BadgeEtat, Pastille } from '../components/ui'
import { useAuth } from '../context/useAuth'
import { accorder, avecUnite, dirhams } from '../format'

const ETATS = [['', 'Tous les états'], ['normal', 'Normal'], ['faible', 'Stock faible'], ['rupture', 'Rupture']]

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
      outilsEntete={({ params, echouer }) => (
        <>
          <EtatStock filtres={params} onErreur={echouer} />
          <BoutonExport url="/produits/export" nom="produits" filtres={params} onErreur={echouer} />
        </>
      )}
      barre={({ donnees, params, filtrer }) => (
        <>
          {[
            ['categorie_id', 'Catégorie', [['', 'Toutes les catégories'], ...categories]],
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
