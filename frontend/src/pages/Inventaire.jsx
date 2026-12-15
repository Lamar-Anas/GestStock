import { CircleCheck, Eye, Trash2 } from 'lucide-react'
import { useState } from 'react'
import api, { lireErreur } from '../api/client'
import useApi from '../api/useApi'
import { Champ, Entete, Message, Modale, Pagination, Pastille, Recherche, Tableau } from '../components/ui'
import { useAuth } from '../context/useAuth'
import { accorder, avecUnite, jourDe } from '../format'

/** Brouillon gardé dans le navigateur : fermer la page ne fait pas perdre le comptage. */
function useBrouillon(cle) {
  const [saisies, setSaisies] = useState(() => {
    try { return JSON.parse(localStorage.getItem(cle)) ?? {} } catch { return {} }
  })
  const changer = (suivantes) => {
    setSaisies(suivantes)
    try { localStorage.setItem(cle, JSON.stringify(suivantes)) } catch { /* stockage bloqué */ }
  }
  return [saisies, changer]
}

function Ecart({ attendu, compte }) {
  const ecart = compte - attendu
  if (!ecart) return <Pastille ton="vert">Conforme</Pastille>
  return <Pastille ton={ecart > 0 ? 'bleu' : 'rouge'}>{ecart > 0 ? `+${ecart}` : `−${-ecart}`}</Pastille>
}

function Confirmation({ saisies, onFermer, onValide, onRefus }) {
  const [note, setNote] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const lignes = Object.entries(saisies).map(([id, s]) => ({ id: Number(id), ...s, compte: Number(s.compte) }))
  const ecarts = lignes.filter((l) => l.compte !== l.attendu)

  const valider = async () => {
    setEnvoi(true)
    try {
      const { data } = await api.post('/inventaires', {
        note, lignes: lignes.map((l) => ({ produit_id: l.id, stock_attendu: l.attendu, quantite_comptee: l.compte })),
      })
      onValide(`Inventaire n° ${data.data.id} validé : ${accorder(lignes.length, 'produit')}, ${accorder(ecarts.length, 'correction')} de stock.`)
    } catch (e) {
      onRefus(lireErreur(e))
    }
  }

  return (
    <Modale titre="Valider l'inventaire" onFermer={onFermer}>
      <p className="mb-4 text-sm">
        {accorder(lignes.length, 'produit compté')}. {ecarts.length
          ? `Le stock sera corrigé pour ${accorder(ecarts.length, 'produit')} :` : 'Aucun écart : le stock ne changera pas.'}
      </p>
      {ecarts.length > 0 && (
        <div className="panneau mb-4 max-h-64 overflow-y-auto">
          <Tableau lignes={ecarts} colonnes={[
            ['Produit', (l) => l.nom],
            ['Attendu', (l) => l.attendu, 'nombre'],
            ['Compté', (l) => l.compte, 'nombre'],
            ['Écart', (l) => <Ecart {...l} />],
          ]} />
        </div>
      )}
      <Champ label="Note (facultatif)" maxLength={200} placeholder="Ex. Inventaire de fin d'année" value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className="bouton-neutre" onClick={onFermer}>Annuler</button>
        <button type="button" className="bouton-principal" disabled={envoi} onClick={valider}>{envoi ? 'Enregistrement…' : 'Confirmer'}</button>
      </div>
    </Modale>
  )
}

function Detail({ inventaire, onFermer }) {
  const { donnees, erreur } = useApi(`/inventaires/${inventaire.id}`)
  return (
    <Modale titre={`Inventaire n° ${inventaire.id} du ${jourDe(inventaire.date)}`} large onFermer={onFermer}>
      {inventaire.note && <p className="mb-4 text-sm text-doux">{inventaire.note}</p>}
      <div className="panneau max-h-96 overflow-y-auto">
        <Tableau lignes={donnees?.data} erreur={erreur} colonnes={[
          ['Référence', (l) => l.sku],
          ['Produit', (l) => l.nom],
          ['Attendu', (l) => avecUnite(l.stock_attendu, l.unite), 'nombre'],
          ['Compté', (l) => avecUnite(l.quantite_comptee, l.unite), 'nombre'],
          ['Écart', (l) => <Ecart attendu={l.stock_attendu} compte={l.quantite_comptee} />],
        ]} />
      </div>
      <div className="mt-6 text-right"><button type="button" className="bouton-neutre" onClick={onFermer}>Fermer</button></div>
    </Modale>
  )
}

export default function Inventaire() {
  const { user, rafraichirAlertes, peutStock } = useAuth()
  const [params, setParams] = useState({ page: 1 })
  const [page, setPage] = useState(1)
  const [saisies, setSaisies] = useBrouillon(`gesstock_inventaire_${user.id}`)
  const [message, setMessage] = useState({ texte: '' })
  const [fenetre, setFenetre] = useState(null) // 'validation' ou un inventaire passé
  const categories = useApi('/categories', { tous: 1 }).donnees?.data ?? []
  const produits = useApi('/produits', params)
  const historique = useApi('/inventaires', { page })

  const filtrer = (nom, valeur) => setParams((p) => ({ ...p, [nom]: valeur, page: 1 }))
  const nombreComptes = Object.keys(saisies).length
  const nombreEcarts = Object.values(saisies).filter((s) => Number(s.compte) !== s.attendu).length

  const compter = (p, valeur) => {
    const compte = valeur.replace(/\D/g, '').slice(0, 7)
    const { [p.id]: _, ...autres } = saisies
    // Le stock attendu est retenu au moment du comptage : l'API refuse s'il a bougé depuis.
    setSaisies(compte === '' ? autres : { ...autres, [p.id]: { nom: p.nom, attendu: p.quantite_stock, compte } })
  }

  const valide = (texte) => {
    setFenetre(null)
    setSaisies({})
    setMessage({ texte })
    produits.recharger()
    historique.recharger()
    rafraichirAlertes()
  }

  const refuse = ({ message: texte, champs }) => {
    const aRecompter = Object.entries(champs).filter(([cle]) => cle.startsWith('produit_'))
    const restantes = { ...saisies }
    const details = aRecompter.map(([cle, detail]) => {
      const id = cle.replace('produit_', '')
      delete restantes[id]
      return `${saisies[id].nom} : ${detail}`
    })
    setFenetre(null)
    setSaisies(restantes)
    setMessage({ type: 'erreur', texte: details.join(' ') || Object.values(champs)[0] || texte })
    produits.recharger()
  }

  return (
    <>
      <Entete titre="Inventaire physique" sousTitre={peutStock
        ? 'Saisissez les quantités comptées : les corrections de stock sont créées automatiquement'
        : 'Inventaires validés et écarts corrigés'}>
        {peutStock && <>
        <Recherche texte="Rechercher un produit" onChercher={(texte) => filtrer('search', texte)} />
        <button type="button" className="bouton-principal" disabled={!nombreComptes} onClick={() => { setMessage({ texte: '' }); setFenetre('validation') }}>
          <CircleCheck className="size-4" aria-hidden="true" />Valider l'inventaire
        </button>
        </>}
      </Entete>

      <div className="contenu space-y-6">
        {message.texte && <Message type={message.type}>{message.texte}</Message>}
        {peutStock && <section className="panneau overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 p-4">
            <select className="champ sm:!w-52" aria-label="Catégorie" value={params.categorie_id ?? ''} onChange={(e) => filtrer('categorie_id', e.target.value)}>
              <option value="">Toutes les catégories</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
            </select>
            <div className="flex flex-wrap items-center gap-2 text-sm sm:ml-auto">
              <Pastille>{accorder(nombreComptes, 'produit compté')}</Pastille>
              <Pastille ton={nombreEcarts ? 'ambre' : 'vert'}>{accorder(nombreEcarts, 'écart')}</Pastille>
              {nombreComptes > 0 && (
                <button type="button" className="bouton-petit" onClick={() => setSaisies({})}>
                  <Trash2 className="size-3.5" aria-hidden="true" />Effacer le comptage
                </button>
              )}
            </div>
          </div>
          <Tableau lignes={produits.donnees?.data} erreur={produits.erreur} vide="Aucun produit trouvé."
            colonnes={[
              ['Référence', (p) => p.sku, 'whitespace-nowrap'],
              ['Produit', (p) => <><strong className="font-semibold">{p.nom}</strong> <span className="block text-xs text-doux">{p.categorie}</span></>],
              ['Stock attendu', (p) => avecUnite(p.quantite_stock, p.unite), 'nombre'],
              ['Quantité comptée', (p) => (
                <input className="champ !w-28 text-right tabular-nums" inputMode="numeric" aria-label={`Quantité comptée pour ${p.nom}`}
                  value={saisies[p.id]?.compte ?? ''} onChange={(e) => compter(p, e.target.value)} />
              )],
              ['Écart', (p) => (saisies[p.id] ? <Ecart attendu={saisies[p.id].attendu} compte={Number(saisies[p.id].compte)} /> : <span className="text-doux">Non compté</span>)],
            ]} />
          <Pagination meta={produits.donnees?.meta} onPage={(n) => setParams({ ...params, page: n })} />
        </section>}

        <section className="panneau overflow-hidden">
          <h2 className="p-4 text-base font-semibold">Inventaires validés</h2>
          <Tableau lignes={historique.donnees?.data} erreur={historique.erreur} vide="Aucun inventaire pour le moment."
            colonnes={[
              ['N°', (i) => i.id],
              ['Date', (i) => jourDe(i.date), 'tabular-nums'],
              ['Note', (i) => i.note ?? '—'],
              ['Produits comptés', (i) => i.lignes_count],
              ['Écarts corrigés', (i) => <Pastille ton={i.ecarts_count ? 'ambre' : 'vert'}>{i.ecarts_count}</Pastille>],
              ['Responsable', (i) => i.utilisateur],
              ['Actions', (i) => <button type="button" className="bouton-petit" onClick={() => setFenetre(i)}><Eye className="size-3.5" aria-hidden="true" />Détail</button>],
            ]} />
          <Pagination meta={historique.donnees?.meta} onPage={setPage} />
        </section>
      </div>

      {fenetre === 'validation' && <Confirmation saisies={saisies} onFermer={() => setFenetre(null)} onValide={valide} onRefus={refuse} />}
      {fenetre?.id && <Detail inventaire={fenetre} onFermer={() => setFenetre(null)} />}
    </>
  )
}
