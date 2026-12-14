import useApi from '../api/useApi'
import PageFiches from '../components/PageFiches'
import { BadgeEtat, Niveau } from '../components/ui'
import { useAuth } from '../context/useAuth'
import { dirhams } from '../format'

export default function Produits() {
  const { rafraichirAlertes } = useAuth()
  const { donnees } = useApi('/categories', { tous: 1 })
  const categories = (donnees?.data ?? []).map((c) => [c.id, c.nom])

  return (
    <PageFiches
      titre="Produits"
      url="/produits"
      recherche="Rechercher par nom ou référence"
      filtres={[
        { name: 'categorie_id', label: 'Catégorie', options: [['', 'Toutes les catégories'], ...categories] },
        { name: 'etat', label: 'État du stock', options: [['', 'Tous les états'], ['normal', 'Normal'], ['faible', 'Stock faible'], ['rupture', 'Rupture']] },
      ]}
      libelles={{ ajouter: 'Ajouter un produit', enregistre: 'Produit enregistré.', supprime: 'Produit supprimé.', vide: 'Aucun produit trouvé.' }}
      apresChangement={rafraichirAlertes}
      colonnes={[
        ['Produit', (p) => <><strong>{p.nom}</strong> <span className="block text-xs text-doux">{p.sku}</span></>],
        ['Catégorie', (p) => p.categorie, 'hidden xl:table-cell'],
        ["Prix d'achat", (p) => dirhams(p.prix_achat), 'nombre hidden xl:table-cell'],
        ['Prix de vente', (p) => dirhams(p.prix_vente), 'nombre'],
        ['Stock', (p) => <Niveau produit={p} />],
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
