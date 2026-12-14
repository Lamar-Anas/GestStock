import { Printer } from 'lucide-react'
import { useCallback, useState } from 'react'
import api, { sansVides } from '../api/client'
import { accorder, aujourdhui, avecUnite, dateFr, dirhams } from '../format'
import Impression, { TableauImprime } from './Impression'

const ETATS = { normal: 'Normal', faible: 'Stock faible', rupture: 'Rupture' }

/** Imprime tous les produits correspondant aux filtres, pas seulement la page affichée. */
export default function EtatStock({ filtres, onErreur }) {
  const [produits, setProduits] = useState(null)
  const [attente, setAttente] = useState(false)
  const fini = useCallback(() => setProduits(null), [])

  const imprimer = async () => {
    setAttente(true)
    try {
      const { data } = await api.get('/produits', { params: sansVides({ ...filtres, page: undefined, tous: 1 }) })
      setProduits(data.data)
    } catch (e) {
      onErreur(e)
    } finally {
      setAttente(false)
    }
  }

  return (
    <>
      <button type="button" className="bouton-neutre" disabled={attente} onClick={imprimer}>
        <Printer className="size-4" aria-hidden="true" />Imprimer l'état
      </button>
      {produits && (
        <Impression titre={`État du stock au ${dateFr(aujourdhui())}`} onFini={fini}>
          <TableauImprime lignes={produits} colonnes={[
            ['Référence', (p) => p.sku],
            ['Produit', (p) => p.nom],
            ['Catégorie', (p) => p.categorie],
            ['Stock', (p) => avecUnite(p.quantite_stock, p.unite), true],
            ['Seuil', (p) => p.seuil_alerte, true],
            ['État', (p) => ETATS[p.etat]],
            ['Coût moyen', (p) => dirhams(p.cout_moyen), true],
            ['Valeur', (p) => dirhams(p.valeur), true],
          ]} />
          <p className="mt-4 text-right font-bold">
            {accorder(produits.length, 'produit')}, valeur totale : {dirhams(produits.reduce((total, p) => total + p.valeur, 0))}
          </p>
        </Impression>
      )}
    </>
  )
}
