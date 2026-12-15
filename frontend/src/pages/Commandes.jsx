import { Ban, ClipboardList, PackageCheck, Plus, Printer } from 'lucide-react'
import { useCallback, useState } from 'react'
import api, { lireErreur } from '../api/client'
import useApi from '../api/useApi'
import BonCommande from '../components/BonCommande'
import ChoixProduit from '../components/ChoixProduit'
import { Champ, Entete, ErreurChamp, Message, Modale, Pagination, Pastille, Segments, Tableau } from '../components/ui'
import { useAuth } from '../context/useAuth'
import { accorder, avecUnite, dateFr, dirhams } from '../format'

const STATUTS = { en_cours: ['En cours', 'bleu'], recue: ['Reçue', 'vert'], annulee: ['Annulée', 'gris'] }

/** Message utile pour une erreur qui ne correspond à aucun champ affiché. */
const resumer = ({ message, champs }) => champs.lignes ?? champs.statut ?? message

/** Produits sous leur seuil, avec fournisseur et quantité proposés. L'administrateur ajuste puis valide. */
function Propositions({ propositions, fournisseurs, onCree }) {
  const [lignes, setLignes] = useState(() => propositions.map((p) => ({ ...p, coche: true })))
  const [erreur, setErreur] = useState({ message: '', champs: {} })
  const [envoi, setEnvoi] = useState(false)
  const cochees = lignes.filter((l) => l.coche)
  const total = cochees.reduce((somme, l) => somme + l.quantite * l.prix_unitaire, 0)

  const changer = (id, nom, valeur) => {
    setLignes(lignes.map((l) => (l.produit_id === id ? { ...l, [nom]: valeur } : l)))
    setErreur({ message: '', champs: {} })
  }
  // L'API numérote les erreurs dans l'ordre des lignes envoyées.
  const erreurDe = (l, nom) => erreur.champs[`lignes.${cochees.indexOf(l)}.${nom}`]

  const ajouter = (p) => {
    if (!p) return
    const autres = lignes.filter((l) => l.produit_id !== p.id)
    const connue = lignes.find((l) => l.produit_id === p.id)
    setLignes([...autres, connue ? { ...connue, coche: true } : {
      produit_id: p.id, sku: p.sku, nom: p.nom, unite: p.unite, quantite_stock: p.quantite_stock, seuil_alerte: p.seuil_alerte,
      fournisseur_id: null, quantite: 1, prix_unitaire: p.prix_achat, coche: true,
    }])
  }

  const creer = async () => {
    setEnvoi(true)
    try {
      const { data } = await api.post('/commandes', {
        lignes: cochees.map(({ produit_id, fournisseur_id, quantite, prix_unitaire }) => ({ produit_id, fournisseur_id, quantite, prix_unitaire })),
      })
      onCree(`${accorder(data.data.length, 'commande créée')} : ${data.data.join(', ')}.`)
    } catch (e) {
      setErreur(lireErreur(e))
      setEnvoi(false)
    }
  }

  return (
    <section className="panneau mb-6">
      <div className="flex flex-wrap items-end justify-between gap-4 p-5">
        <div>
          <h2 className="text-base font-semibold">Produits à commander</h2>
          <p className="text-sm text-doux">Produits sous leur seuil et pas encore commandés. Une commande est créée par fournisseur.</p>
        </div>
        <ChoixProduit label="Ajouter un autre produit" className="w-full sm:w-72" produit={null} onChange={ajouter} />
      </div>
      {erreur.message && <div className="px-5"><Message type="erreur">{resumer(erreur)}</Message></div>}
      <Tableau lignes={lignes.map((l) => ({ ...l, id: l.produit_id, ligne: l }))} vide="Aucun produit à commander pour le moment."
        colonnes={[
          ['Choix', (l) => <input type="checkbox" className="size-4 accent-marque" aria-label={`Commander ${l.nom}`} checked={l.coche} onChange={(e) => changer(l.id, 'coche', e.target.checked)} />],
          ['Produit', (l) => <><strong className="font-semibold">{l.nom}</strong> <span className="block text-xs text-doux">{l.sku}</span></>],
          ['Stock / seuil', (l) => `${l.quantite_stock} / ${l.seuil_alerte}`, 'tabular-nums'],
          ['Fournisseur', (l) => (
            <>
              <select className="champ !w-52" aria-label={`Fournisseur pour ${l.nom}`} aria-invalid={!!erreurDe(l.ligne, 'fournisseur_id')} value={l.fournisseur_id ?? ''}
                onChange={(e) => changer(l.id, 'fournisseur_id', e.target.value)}>
                <option value="">Choisir…</option>
                {fournisseurs.map((f) => <option key={f.id} value={f.id}>{f.nom}</option>)}
              </select>
              <ErreurChamp>{erreurDe(l.ligne, 'fournisseur_id')}</ErreurChamp>
            </>
          )],
          ['Quantité', (l) => (
            <>
              <input type="number" min="1" step="1" className="champ !w-24" aria-label={`Quantité de ${l.nom}`} aria-invalid={!!erreurDe(l.ligne, 'quantite')} value={l.quantite}
                onChange={(e) => changer(l.id, 'quantite', e.target.value)} />
              <ErreurChamp>{erreurDe(l.ligne, 'quantite')}</ErreurChamp>
            </>
          )],
          ['Prix unitaire (DH)', (l) => (
            <>
              <input type="number" min="0" step="0.01" className="champ !w-28" aria-label={`Prix de ${l.nom}`} aria-invalid={!!erreurDe(l.ligne, 'prix_unitaire')} value={l.prix_unitaire}
                onChange={(e) => changer(l.id, 'prix_unitaire', e.target.value)} />
              <ErreurChamp>{erreurDe(l.ligne, 'prix_unitaire')}</ErreurChamp>
            </>
          )],
          ['Montant', (l) => dirhams(l.quantite * l.prix_unitaire), 'nombre'],
        ]} />
      <div className="flex flex-wrap items-center justify-end gap-4 border-t border-trait p-4">
        <p className="text-sm">{accorder(cochees.length, 'produit')}, total : <strong>{dirhams(total)}</strong></p>
        <button type="button" className="bouton-principal" disabled={envoi || !cochees.length} onClick={creer}>
          <Plus className="size-4" aria-hidden="true" />{envoi ? 'Création…' : 'Créer les commandes'}
        </button>
      </div>
    </section>
  )
}

function Reception({ commande, onFermer, onFait }) {
  const [quantites, setQuantites] = useState(() => Object.fromEntries(commande.lignes.map((l) => [l.id, l.quantite])))
  const [bon, setBon] = useState('')
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)

  const envoyer = async (e) => {
    e.preventDefault()
    setEnvoi(true)
    try {
      await api.post(`/commandes/${commande.id}/reception`, {
        reference_bon: bon, lignes: commande.lignes.map((l) => ({ id: l.id, quantite_recue: quantites[l.id] })),
      })
      onFait(`${commande.reference} reçue : le stock est à jour.`)
    } catch (err) {
      const details = lireErreur(err)
      setErreur(Object.values(details.champs)[0] ?? details.message)
      setEnvoi(false)
    }
  }

  return (
    <Modale titre={`Réceptionner ${commande.reference}`} onFermer={onFermer}>
      <form onSubmit={envoyer} noValidate>
        <Message type="erreur">{erreur}</Message>
        <p className="mb-4 text-sm text-doux">Corrigez les quantités si la livraison est incomplète. Mettez 0 pour un produit non livré.</p>
        <div className="panneau mb-4 overflow-hidden">
          <Tableau lignes={commande.lignes} colonnes={[
            ['Produit', (l) => l.nom],
            ['Commandé', (l) => avecUnite(l.quantite, l.unite), 'nombre'],
            ['Reçu', (l) => (
              <input type="number" min="0" step="1" className="champ !w-24" aria-label={`Quantité reçue de ${l.nom}`} value={quantites[l.id]}
                onChange={(e) => setQuantites({ ...quantites, [l.id]: e.target.value })} />
            )],
          ]} />
        </div>
        <Champ label="Bon de livraison (facultatif)" name="reference_bon" maxLength={50} placeholder={`Par défaut : ${commande.reference}`} value={bon} onChange={(e) => setBon(e.target.value)} />
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="bouton-neutre" onClick={onFermer}>Fermer</button>
          <button type="submit" className="bouton-entree" disabled={envoi}>{envoi ? 'Enregistrement…' : 'Ajouter au stock'}</button>
        </div>
      </form>
    </Modale>
  )
}

function Annulation({ commande, onFermer, onFait }) {
  const [erreur, setErreur] = useState('')
  const annuler = async () => {
    try {
      await api.post(`/commandes/${commande.id}/annulation`)
      onFait(`${commande.reference} annulée.`)
    } catch (e) {
      setErreur(resumer(lireErreur(e)))
    }
  }
  return (
    <Modale titre={`Annuler ${commande.reference} ?`} onFermer={onFermer}>
      <Message type="erreur">{erreur}</Message>
      <p className="text-sm">Commande pour {commande.fournisseur.nom}. Le stock ne change pas. Les produits encore sous leur seuil seront proposés à nouveau.</p>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className="bouton-neutre" onClick={onFermer}>Garder la commande</button>
        {!erreur && <button type="button" className="bouton-danger" onClick={annuler}>Annuler la commande</button>}
      </div>
    </Modale>
  )
}

function PropositionsAdmin({ version, onCree }) {
  const propositions = useApi('/commandes/propositions', { version })
  const fournisseurs = useApi('/fournisseurs', { tous: 1 })
  const erreur = propositions.erreur ?? fournisseurs.erreur
  if (erreur) return <Message type="erreur">{erreur}</Message>
  if (!propositions.donnees || !fournisseurs.donnees) return <p className="panneau mb-6 p-5 text-sm text-doux">Chargement…</p>
  // Nouvelle liste de propositions : la saisie repart de zéro.
  const cle = propositions.donnees.data.map((p) => p.produit_id).join('-')
  return <Propositions key={`${version}-${cle}`} propositions={propositions.donnees.data} fournisseurs={fournisseurs.donnees.data} onCree={onCree} />
}

export default function Commandes() {
  const { estAdmin, peutStock, rafraichirAlertes } = useAuth()
  const [params, setParams] = useState({ statut: '', page: 1 })
  const [version, setVersion] = useState(0)
  const [succes, setSucces] = useState('')
  const [fenetre, setFenetre] = useState(null) // { type, commande }
  const [bon, setBon] = useState(null)
  const { donnees, erreur, recharger } = useApi('/commandes', params)

  const ouvrir = (type, commande) => { setSucces(''); setFenetre({ type, commande }) }
  const fermer = () => setFenetre(null)
  const fait = (texte) => { fermer(); setSucces(texte); recharger(); setVersion(version + 1); rafraichirAlertes() }
  const bonImprime = useCallback(() => setBon(null), [])

  return (
    <>
      <Entete titre="Commandes fournisseurs" sousTitre="De la proposition à la réception : le stock est mis à jour à la livraison" />
      <div className="contenu">
        <Message>{succes}</Message>
        {estAdmin && <PropositionsAdmin version={version} onCree={fait} />}

        <section className="panneau overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 p-5">
            <h2 className="flex items-center gap-2 text-base font-semibold"><ClipboardList className="size-4" aria-hidden="true" />Commandes</h2>
            <Segments label="Statut" valeur={params.statut} onChange={(statut) => setParams({ statut, page: 1 })}
              options={[['', 'Toutes'], ['en_cours', 'En cours'], ['recue', 'Reçues'], ['annulee', 'Annulées']]} />
          </div>
          <Tableau lignes={donnees?.data} erreur={erreur} vide="Aucune commande à afficher."
            colonnes={[
              ['Référence', (c) => <strong className="font-semibold">{c.reference}</strong>, 'whitespace-nowrap'],
              ['Date', (c) => dateFr(c.date_commande), 'tabular-nums'],
              ['Fournisseur', (c) => c.fournisseur.nom],
              ['Produits', (c) => c.lignes.map((l) => (
                <span key={l.id} className="block">{l.nom} : {l.quantite_recue !== null && l.quantite_recue !== l.quantite ? `${l.quantite_recue} reçus sur ${l.quantite}` : avecUnite(l.quantite, l.unite)}</span>
              ))],
              ['Total', (c) => dirhams(c.total), 'nombre'],
              ['Statut', (c) => <Pastille ton={STATUTS[c.statut][1]}>{STATUTS[c.statut][0]}</Pastille>],
              ['Actions', (c) => (
                <div className="flex gap-2">
                  {c.statut === 'en_cours' && peutStock && <button type="button" className="bouton-petit" onClick={() => ouvrir('reception', c)}><PackageCheck className="size-3.5" aria-hidden="true" />Réceptionner</button>}
                  <button type="button" className="bouton-petit" onClick={() => setBon(c)}><Printer className="size-3.5" aria-hidden="true" />Imprimer</button>
                  {c.statut === 'en_cours' && estAdmin && <button type="button" className="bouton-petit !text-rupture" onClick={() => ouvrir('annulation', c)}><Ban className="size-3.5" aria-hidden="true" />Annuler</button>}
                </div>
              )],
            ]} />
          <Pagination meta={donnees?.meta} onPage={(page) => setParams({ ...params, page })} />
        </section>
      </div>
      {fenetre?.type === 'reception' && <Reception commande={fenetre.commande} onFermer={fermer} onFait={fait} />}
      {fenetre?.type === 'annulation' && <Annulation commande={fenetre.commande} onFermer={fermer} onFait={fait} />}
      {bon && <BonCommande commande={bon} onFini={bonImprime} />}
    </>
  )
}
