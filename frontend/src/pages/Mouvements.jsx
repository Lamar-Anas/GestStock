import { CircleCheck, Download, LogOut, TriangleAlert } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useLocation } from 'react-router-dom'
import api, { lireErreur } from '../api/client'
import useApi from '../api/useApi'
import photoEntree from '../assets/entree.jpg'
import photoSortie from '../assets/sortie.jpg'
import BonImprimable from '../components/BonImprimable'
import BoutonExport from '../components/BoutonExport'
import ChoixProduit from '../components/ChoixProduit'
import ListeMouvements from '../components/ListeMouvements'
import { Champ, Entete, Message, Pagination, Segments } from '../components/ui'
import { useAuth } from '../context/useAuth'
import { accorder, aujourdhui, avecUnite } from '../format'

const MOTIFS = {
  entree: [['approvisionnement', 'Approvisionnement'], ['correction', 'Correction']],
  sortie: [['', 'Choisir un motif…'], ['vente', 'Vente'], ['usage interne', 'Usage interne'], ['perte', 'Perte'], ['casse', 'Casse'], ['correction', 'Correction']],
}

const TYPES = [
  ['entree', 'Entrée de stock (ajout)', Download, 'bg-entree', photoEntree],
  ['sortie', 'Sortie de stock (retrait)', LogOut, 'bg-nuit', photoSortie],
]

const SANS_ERREUR = { message: '', champs: {} }

const vierge = (type, produit_id = '') => ({
  type, produit_id, quantite: '', date_mouvement: aujourdhui(),
  motif: MOTIFS[type][0][0], precision: '', prix_unitaire: '', prix_vente: '', fournisseur_id: '', reference_bon: '',
})

function ChoixType({ valeur, onChange }) {
  return (
    <fieldset className="mb-5 grid gap-3 md:grid-cols-2">
      <legend className="sr-only">Type de mouvement</legend>
      {TYPES.map(([type, texte, Icone, fond, photo]) => {
        const choisi = valeur === type
        return (
          <label key={type} className={`relative flex min-h-12 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-lg px-4 font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-marque ${
            choisi ? `${fond} text-white` : 'bg-slate-100 text-doux ring-1 ring-slate-300 ring-inset hover:bg-slate-200'}`}>
            <img src={photo} alt="" className={`absolute inset-y-0 right-0 hidden h-full w-52 mask-l-from-40% object-cover sm:block ${choisi ? '' : 'opacity-40 grayscale'}`} />
            <input type="radio" name="type" className="sr-only" checked={choisi} onChange={() => onChange(type)} />
            <span className="relative flex items-center gap-2 sm:mr-40"><Icone className="size-5" aria-hidden="true" />{texte}</span>
          </label>
        )
      })}
    </fieldset>
  )
}

function Saisie({ fournisseurs, initial, onEnregistre }) {
  const [v, setV] = useState(() => vierge(initial?.type ?? 'entree', initial?.produit_id))
  const [erreur, setErreur] = useState(SANS_ERREUR)
  const [succes, setSucces] = useState('')
  const [envoi, setEnvoi] = useState(false)

  const entree = v.type === 'entree'
  const correction = v.motif === 'correction'
  const livraison = entree && !correction
  const vente = !entree && v.motif === 'vente'
  // Relu depuis l'API pour afficher le stock du moment ; en attendant, la ligne choisie suffit.
  const [choisi, setChoisi] = useState(null)
  const fiche = useApi(v.produit_id ? `/produits/${v.produit_id}` : null)
  const produit = v.produit_id && fiche.donnees?.data.id === v.produit_id ? fiche.donnees.data : choisi
  // Simple avertissement : le contrôle qui compte est fait par l'API, dans la transaction.
  const insuffisant = !entree && produit && Number(v.quantite) > produit.quantite_stock

  const champ = (name) => ({
    name, value: v[name], erreur: erreur.champs[name],
    onChange: (e) => {
      setV({ ...v, [name]: e.target.value })
      setErreur({ message: '', champs: { ...erreur.champs, [name]: undefined } })
    },
  })

  const changerType = (type) => {
    setV({ ...vierge(type, v.produit_id), quantite: v.quantite, date_mouvement: v.date_mouvement })
    setErreur(SANS_ERREUR)
    setSucces('')
  }

  const envoyer = async (e) => {
    e.preventDefault()
    setEnvoi(true)
    setSucces('')
    try {
      const { data: { data: enregistre } } = await api.post('/mouvements', { ...v, prix_unitaire: livraison ? v.prix_unitaire : '', prix_vente: vente ? v.prix_vente : '' })
      setErreur(SANS_ERREUR)
      setSucces(`${entree ? 'Entrée' : 'Sortie'} de ${avecUnite(enregistre.quantite, enregistre.produit.unite)} enregistrée pour « ${enregistre.produit.nom} ».`)
      setChoisi(null)
      setV(vierge(v.type))
      onEnregistre()
    } catch (err) {
      setErreur(lireErreur(err))
      fiche.recharger()
    } finally {
      setEnvoi(false)
    }
  }

  const quantite = champ('quantite')
  if (insuffisant) quantite.erreur ??= `Stock insuffisant : ${avecUnite(produit.quantite_stock, produit.unite)} en stock`

  return (
    <form onSubmit={envoyer} noValidate className="panneau mb-6 p-5">
      <h2 className="mb-4 text-base font-semibold">Nouvelle opération de stock</h2>
      <ChoixType valeur={v.type} onChange={changerType} />
      <Message>{succes}</Message>
      <Message type="erreur">{erreur.message}</Message>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <ChoixProduit label="Produit" required produit={produit} erreur={erreur.champs.produit_id}
            onChange={(p) => {
              setChoisi(p)
              setV({ ...v, produit_id: p?.id ?? '' })
              setErreur(SANS_ERREUR)
            }} />
          {produit && <p className="mt-1.5 text-sm text-doux">Stock actuel : <strong className="text-encre">{avecUnite(produit.quantite_stock, produit.unite)}</strong></p>}
        </div>
        <Champ label="Quantité" type="number" min="1" step="1" required {...quantite} />
        <Champ label="Date" type="date" max={aujourdhui()} required {...champ('date_mouvement')} />
        <Champ label="Motif" required options={MOTIFS[v.type]} {...champ('motif')} />
        <Champ label="Fournisseur" required={entree && !correction} disabled={!entree} {...champ('fournisseur_id')}
          options={[['', !entree ? 'Réservé aux entrées' : correction ? 'Aucun' : 'Choisir un fournisseur…'], ...fournisseurs.map((f) => [f.id, f.nom])]} />
        <Champ label="Bon de livraison" disabled={!entree} placeholder={entree ? 'N° de BL ou référence…' : 'Réservé aux entrées'} {...champ('reference_bon')} />
        {livraison && (
          <Champ label="Prix d'achat unitaire (DH)" type="number" min="0" step="0.01" {...champ('prix_unitaire')}
            placeholder={produit ? `Prix de la fiche : ${produit.prix_achat}` : 'Prix de la fiche par défaut'} />
        )}
        {vente && (
          <Champ label="Prix de vente unitaire (DH)" type="number" min="0" step="0.01" {...champ('prix_vente')}
            placeholder={produit ? `Prix de la fiche : ${produit.prix_vente}` : 'Prix de la fiche par défaut'} />
        )}
        {correction && <Champ label="Raison de la correction" required className="sm:col-span-2 lg:col-span-3" {...champ('precision')} />}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
        {insuffisant && (
          <p role="status" className="flex min-h-10 flex-1 basis-80 items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800">
            <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
            Stock insuffisant pour cette sortie (demandé : {v.quantite}, disponible : {produit.quantite_stock})
          </p>
        )}
        <button type="submit" className="bouton-degrade" disabled={envoi}>
          <CircleCheck className="size-4" aria-hidden="true" />{envoi ? 'Enregistrement…' : "Enregistrer l'opération"}
        </button>
      </div>
    </form>
  )
}

export default function Mouvements() {
  const { state } = useLocation()
  const { rafraichirAlertes, peutStock } = useAuth()
  const [filtres, setFiltres] = useState({ page: 1 })
  const [bon, setBon] = useState(null)
  const [produitFiltre, setProduitFiltre] = useState(null)
  const [panne, setPanne] = useState('')
  const fournisseurs = useApi('/fournisseurs', { tous: 1 })
  const historique = useApi('/mouvements', filtres)

  const listeFournisseurs = fournisseurs.donnees?.data ?? []
  const jour = historique.donnees?.aujourdhui
  const filtrer = (name, valeur) => setFiltres({ ...filtres, [name]: valeur, page: 1 })
  const filtre = (name) => ({ value: filtres[name] ?? '', onChange: (e) => filtrer(name, e.target.value) })
  const bonImprime = useCallback(() => setBon(null), [])

  return (
    <>
      <Entete titre="Mouvements de stock" sousTitre={peutStock ? 'Enregistrer les entrées et sorties de marchandises • Historique des opérations' : 'Historique des entrées et sorties de marchandises'}>
        {jour && (
          <p className="rounded-lg bg-slate-100 px-3 py-2 text-sm tabular-nums">
            Aujourd'hui : <strong className="font-semibold text-entree">+{accorder(jour.entrees, 'entrée')}</strong>
            <span className="mx-2 text-slate-400" aria-hidden="true">|</span>
            <strong className="font-semibold text-sortie">−{accorder(jour.sorties, 'sortie')}</strong>
          </p>
        )}
      </Entete>

      <div className="contenu">
        {peutStock && (
          <Saisie fournisseurs={listeFournisseurs} initial={state}
            onEnregistre={() => { historique.recharger(); rafraichirAlertes() }} />
        )}

        <section className="panneau">
          <div className="p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold">Historique des mouvements</h2>
              <BoutonExport url="/mouvements/export" nom="mouvements" filtres={filtres} onErreur={(e) => setPanne(lireErreur(e).message)} />
            </div>
            <Message type="erreur">{panne}</Message>
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <p className="mb-1.5 text-sm font-medium" aria-hidden="true">Type</p>
                <Segments label="Type" valeur={filtres.type ?? ''} onChange={(type) => filtrer('type', type)}
                  options={[['', 'Tous'], ['entree', 'Entrée'], ['sortie', 'Sortie']]} />
              </div>
              <ChoixProduit label="Produit" className="w-full sm:w-64" vide="Tous les produits" produit={produitFiltre}
                onChange={(p) => { setProduitFiltre(p); filtrer('produit_id', p?.id ?? '') }} />
              <Champ label="Fournisseur" className="w-full sm:w-52" options={[['', 'Tous'], ...listeFournisseurs.map((f) => [f.id, f.nom])]} {...filtre('fournisseur_id')} />
              <Champ label="Du" type="date" {...filtre('date_debut')} />
              <Champ label="Au" type="date" {...filtre('date_fin')} />
            </div>
          </div>
          <ListeMouvements lignes={historique.donnees?.data} erreur={historique.erreur} onImprimer={setBon} />
          <Pagination meta={historique.donnees?.meta} onPage={(page) => setFiltres({ ...filtres, page })} />
        </section>
      </div>
      {bon && <BonImprimable mouvement={bon} onFini={bonImprime} />}
    </>
  )
}
