import { Link, useNavigate } from 'react-router-dom'
import useApi from '../api/useApi'
import { BadgeEtat, Entete, Niveau, Pastille, Tableau } from '../components/ui'
import { useAuth } from '../context/useAuth'

export default function Alertes() {
  const { donnees, erreur } = useApi('/alertes')
  const { estAdmin, peutStock } = useAuth()
  const naviguer = useNavigate()
  const compter = (etat) => donnees.data.filter((p) => p.etat === etat).length
  return (
    <>
      <Entete titre="Alertes de stock" sousTitre="Produits en rupture ou sous leur seuil d'alerte">
        {donnees && <><Pastille ton="rougePlein">{compter('rupture')} en rupture</Pastille><Pastille ton="ambrePlein">{compter('faible')} en stock faible</Pastille></>}
        {estAdmin && <Link to="/commandes" className="bouton-principal">Préparer les commandes</Link>}
      </Entete>
      <div className="contenu">
        <section className="panneau overflow-hidden">
          <Tableau lignes={donnees?.data} erreur={erreur} vide="Aucune alerte : tous les produits sont au-dessus de leur seuil."
            colonnes={[
              ['Produit', (p) => <><strong className="font-semibold">{p.nom}</strong> <span className="block text-xs text-doux">{p.sku}</span></>],
              ['Catégorie', (p) => p.categorie],
              ['État', (p) => <BadgeEtat etat={p.etat} />],
              ['Stock restant', (p) => <Niveau produit={p} />],
              ["Seuil d'alerte", (p) => p.seuil_alerte, 'tabular-nums'],
              ...(!peutStock ? [] : [['Actions', (p) => (
                <button type="button" className="bouton-petit" onClick={() => naviguer('/mouvements', { state: { produit_id: p.id, type: 'entree' } })}>
                  Réapprovisionner
                </button>
              )]]),
            ]} />
        </section>
      </div>
    </>
  )
}
