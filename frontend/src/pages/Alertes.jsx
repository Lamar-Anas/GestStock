import { useNavigate } from 'react-router-dom'
import useApi from '../api/useApi'
import { BadgeEtat, Entete, Niveau, Tableau } from '../components/ui'

export default function Alertes() {
  const { donnees, erreur } = useApi('/alertes')
  const naviguer = useNavigate()
  return (
    <>
      <Entete titre="Alertes de stock" />
      <Tableau lignes={donnees?.data} erreur={erreur} vide="Aucune alerte : tous les produits sont au-dessus de leur seuil."
        colonnes={[
          ['Produit', (p) => <><strong>{p.nom}</strong> <span className="block text-xs text-doux">{p.sku}</span></>],
          ['Catégorie', (p) => p.categorie],
          ['État', (p) => <BadgeEtat etat={p.etat} />],
          ['Stock restant', (p) => <Niveau produit={p} />],
          ['Seuil', (p) => p.seuil_alerte, 'nombre'],
          ['Actions', (p) => (
            <button type="button" className="lien" onClick={() => naviguer('/mouvements', { state: { produit_id: p.id, type: 'entree' } })}>
              Enregistrer une entrée
            </button>
          ), 'text-right'],
        ]} />
    </>
  )
}
