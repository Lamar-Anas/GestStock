import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import api, { lireErreur } from '../api/client'
import useApi from '../api/useApi'
import ListeMouvements from '../components/ListeMouvements'
import { Champ, Entete, Message, Pagination } from '../components/ui'
import { useAuth } from '../context/useAuth'
import { aujourdhui } from '../format'

const MOTIFS = {
  entree: [['approvisionnement', 'Approvisionnement'], ['correction', 'Correction']],
  sortie: [['', 'Choisir…'], ['vente', 'Vente'], ['usage interne', 'Usage interne'], ['perte', 'Perte'], ['casse', 'Casse'], ['correction', 'Correction']],
}

const vierge = (type, produit_id = '') => ({
  type, produit_id, quantite: '', date_mouvement: aujourdhui(),
  motif: MOTIFS[type][0][0], precision: '', fournisseur_id: '', reference_bon: '',
})

function Saisie({ produits, fournisseurs, initial, onEnregistre }) {
  const [v, setV] = useState(() => vierge(initial?.type ?? 'entree', initial?.produit_id))
  const [erreur, setErreur] = useState({ message: '', champs: {} })
  const [succes, setSucces] = useState('')
  const [envoi, setEnvoi] = useState(false)

  const entree = v.type === 'entree'
  const correction = v.motif === 'correction'
  const produit = produits.find((p) => p.id === Number(v.produit_id))
  const champ = (name) => ({
    name, value: v[name], erreur: erreur.champs[name],
    onChange: (e) => setV({ ...v, [name]: e.target.value }),
  })

  const changerType = (type) => {
    setV({ ...vierge(type, v.produit_id), quantite: v.quantite, date_mouvement: v.date_mouvement })
    setErreur({ message: '', champs: {} })
    setSucces('')
  }

  const envoyer = async (e) => {
    e.preventDefault()
    setEnvoi(true)
    setSucces('')
    try {
      await api.post('/mouvements', v)
      setErreur({ message: '', champs: {} })
      setSucces(`${entree ? 'Entrée' : 'Sortie'} de ${v.quantite} enregistrée pour « ${produit.nom} ».`)
      setV(vierge(v.type))
      onEnregistre()
    } catch (err) {
      setErreur(lireErreur(err))
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <form onSubmit={envoyer} noValidate className="panneau mb-8 p-5">
      <fieldset className="mb-5 inline-flex rounded-md border border-trait p-1">
        <legend className="sr-only">Type de mouvement</legend>
        {[['entree', 'Entrée', 'bg-entree'], ['sortie', 'Sortie', 'bg-sortie']].map(([type, texte, fond]) => (
          <label key={type} className={`flex min-h-9 cursor-pointer items-center rounded px-5 text-sm font-semibold has-focus-visible:outline-2 ${v.type === type ? `${fond} text-white` : 'text-doux'}`}>
            <input type="radio" name="type" className="sr-only" checked={v.type === type} onChange={() => changerType(type)} />
            {texte}
          </label>
        ))}
      </fieldset>
      <Message>{succes}</Message>
      <Message type="erreur">{erreur.message}</Message>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <Champ label="Produit" required {...champ('produit_id')}
            options={[['', 'Choisir…'], ...produits.map((p) => [p.id, `${p.nom} (${p.sku})`])]} />
          {produit && <p className="mt-1 text-sm text-doux">En stock : <strong className="text-encre">{produit.quantite_stock}</strong> {produit.unite}</p>}
        </div>
        <Champ label="Quantité" type="number" min="1" step="1" required {...champ('quantite')} />
        <Champ label="Date" type="date" max={aujourdhui()} required {...champ('date_mouvement')} />
        <Champ label="Motif" required options={MOTIFS[v.type]} {...champ('motif')} />
        {correction && <Champ label="Raison de la correction" required {...champ('precision')} />}
        {entree && (
          <>
            <Champ label="Fournisseur" required={!correction} {...champ('fournisseur_id')}
              options={[['', correction ? 'Aucun' : 'Choisir…'], ...fournisseurs.map((f) => [f.id, f.nom])]} />
            <Champ label="Bon de livraison" {...champ('reference_bon')} />
          </>
        )}
      </div>
      <button type="submit" className="bouton-principal mt-5" disabled={envoi}>
        {entree ? "Enregistrer l'entrée" : 'Enregistrer la sortie'}
      </button>
    </form>
  )
}

export default function Mouvements() {
  const { state } = useLocation()
  const { rafraichirAlertes } = useAuth()
  const [filtres, setFiltres] = useState({ page: 1 })
  const produits = useApi('/produits', { tous: 1 })
  const fournisseurs = useApi('/fournisseurs', { tous: 1 })
  const historique = useApi('/mouvements', filtres)

  const listeProduits = produits.donnees?.data ?? []
  const listeFournisseurs = fournisseurs.donnees?.data ?? []
  const filtre = (name) => ({ value: filtres[name] ?? '', onChange: (e) => setFiltres({ ...filtres, [name]: e.target.value, page: 1 }) })

  return (
    <>
      <Entete titre="Mouvements de stock" />
      <Saisie produits={listeProduits} fournisseurs={listeFournisseurs} initial={state}
        onEnregistre={() => { produits.recharger(); historique.recharger(); rafraichirAlertes() }} />

      <h2 className="mb-3 text-lg font-bold">Historique</h2>
      <div className="mb-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Champ label="Type" options={[['', 'Tous'], ['entree', 'Entrées'], ['sortie', 'Sorties']]} {...filtre('type')} />
        <Champ label="Produit" options={[['', 'Tous'], ...listeProduits.map((p) => [p.id, p.nom])]} {...filtre('produit_id')} />
        <Champ label="Fournisseur" options={[['', 'Tous'], ...listeFournisseurs.map((f) => [f.id, f.nom])]} {...filtre('fournisseur_id')} />
        <Champ label="Du" type="date" {...filtre('date_debut')} />
        <Champ label="Au" type="date" {...filtre('date_fin')} />
      </div>
      <ListeMouvements lignes={historique.donnees?.data} erreur={historique.erreur} />
      <Pagination meta={historique.donnees?.meta} onPage={(page) => setFiltres({ ...filtres, page })} />
    </>
  )
}
