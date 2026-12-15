import { Lock, LockOpen, Printer } from 'lucide-react'
import { useCallback, useState } from 'react'
import api, { lireErreur } from '../api/client'
import useApi from '../api/useApi'
import Impression, { Infos, TableauImprime } from '../components/Impression'
import { Entete, Message, Modale, Tableau } from '../components/ui'
import { useAuth } from '../context/useAuth'
import { avecUnite, dateFr, dateHeure, dirhams, moisFr, pourcent } from '../format'

function Document({ cloture: c, onFini }) {
  return (
    <Impression titre={`Clôture de ${moisFr(c.mois)}`} onFini={onFini}>
      <Infos lignes={[
        ['Arrêté au', dateFr(c.date_fin)],
        ['Clôturé par', `${c.utilisateur}, le ${dateHeure(c.cloture_le)}`],
        ["Chiffre d'affaires", dirhams(c.resume.chiffre_affaires)],
        ['Marge brute', `${dirhams(c.resume.marge)}${c.resume.taux_marge === null ? '' : ` (${pourcent(c.resume.taux_marge)})`}`],
        ['Achats', dirhams(c.resume.achats)],
        ['Pertes et casse', dirhams(c.resume.pertes)],
      ]} />
      <TableauImprime lignes={c.lignes.map((l) => ({ ...l, id: l.produit_id }))} colonnes={[
        ['Référence', (l) => l.sku],
        ['Produit', (l) => l.nom],
        ['Quantité', (l) => avecUnite(l.quantite, l.unite), true],
        ['Coût moyen', (l) => dirhams(l.cout_moyen), true],
        ['Valeur', (l) => dirhams(l.valeur), true],
      ]} />
      <p className="mt-4 text-right font-bold">Valeur du stock au {dateFr(c.date_fin)} : {dirhams(c.valeur_stock)}</p>
      <div className="mt-16 flex justify-between"><p>Signature du comptable</p><p>Signature du responsable</p></div>
    </Impression>
  )
}

export default function Clotures() {
  const { estAdmin } = useAuth()
  const { donnees, erreur, recharger } = useApi('/clotures')
  const [fenetre, setFenetre] = useState(null) // 'cloture' ou la clôture à rouvrir
  const [message, setMessage] = useState({ texte: '' })
  const [envoi, setEnvoi] = useState(false)
  const [document, setDocument] = useState(null)
  const fini = useCallback(() => setDocument(null), [])

  const agir = async (requete, texte) => {
    setEnvoi(true)
    try {
      await requete()
      setMessage({ texte })
      recharger()
    } catch (e) {
      setMessage({ type: 'erreur', texte: lireErreur(e).message })
    } finally {
      setEnvoi(false)
      setFenetre(null)
    }
  }
  const imprimer = async (c) => {
    try {
      setDocument((await api.get(`/clotures/${c.id}`)).data.data)
    } catch (e) {
      setMessage({ type: 'erreur', texte: lireErreur(e).message })
    }
  }

  const prochain = donnees?.prochain
  const derniere = donnees?.data[0]

  return (
    <>
      <Entete titre="Clôtures mensuelles" sousTitre="Figer la valeur du stock à la fin de chaque mois : aucun mouvement ne peut ensuite y être daté">
        {prochain && (
          <button type="button" className="bouton-principal" onClick={() => { setMessage({ texte: '' }); setFenetre('cloture') }}>
            <Lock className="size-4" aria-hidden="true" />Clôturer {moisFr(prochain)}
          </button>
        )}
      </Entete>
      <div className="contenu">
        {message.texte && <Message type={message.type}>{message.texte}</Message>}
        <section className="panneau overflow-hidden">
          <Tableau lignes={donnees?.data} erreur={erreur} vide="Aucun mois clôturé pour le moment."
            colonnes={[
              ['Mois', (c) => <strong className="font-semibold first-letter:uppercase">{moisFr(c.mois)}</strong>],
              ['Valeur du stock', (c) => dirhams(c.valeur_stock), 'nombre'],
              ["Chiffre d'affaires", (c) => dirhams(c.resume.chiffre_affaires), 'nombre'],
              ['Marge brute', (c) => dirhams(c.resume.marge), 'nombre'],
              ['Achats', (c) => dirhams(c.resume.achats), 'nombre'],
              ['Clôturé par', (c) => <>{c.utilisateur}<span className="block text-xs text-doux">{dateHeure(c.cloture_le)}</span></>],
              ['Actions', (c) => (
                <div className="flex gap-2">
                  <button type="button" className="bouton-petit" onClick={() => imprimer(c)}><Printer className="size-3.5" aria-hidden="true" />Imprimer</button>
                  {estAdmin && c.id === derniere.id && (
                    <button type="button" className="bouton-petit" onClick={() => { setMessage({ texte: '' }); setFenetre(c) }}>
                      <LockOpen className="size-3.5" aria-hidden="true" />Rouvrir
                    </button>
                  )}
                </div>
              )],
            ]} />
        </section>
      </div>

      {fenetre === 'cloture' && (
        <Modale titre={`Clôturer ${moisFr(prochain)} ?`} onFermer={() => setFenetre(null)}>
          <p className="text-sm">La valeur du stock au dernier jour du mois sera enregistrée et ne changera plus.
            Plus aucun mouvement ne pourra être daté dans ce mois ni avant. Seul un administrateur peut rouvrir le dernier mois clôturé.</p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" className="bouton-neutre" onClick={() => setFenetre(null)}>Annuler</button>
            <button type="button" className="bouton-principal" disabled={envoi}
              onClick={() => agir(() => api.post('/clotures', { mois: prochain }), `Le mois de ${moisFr(prochain)} est clôturé.`)}>
              {envoi ? 'Clôture…' : 'Clôturer le mois'}
            </button>
          </div>
        </Modale>
      )}
      {fenetre?.id && (
        <Modale titre={`Rouvrir ${moisFr(fenetre.mois)} ?`} onFermer={() => setFenetre(null)}>
          <p className="text-sm">Les mouvements pourront de nouveau être datés dans ce mois. La valeur figée sera supprimée ; l'action est notée dans le journal.</p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" className="bouton-neutre" onClick={() => setFenetre(null)}>Annuler</button>
            <button type="button" className="bouton-danger" disabled={envoi}
              onClick={() => agir(() => api.delete(`/clotures/${fenetre.id}`), `Le mois de ${moisFr(fenetre.mois)} est rouvert.`)}>
              Rouvrir le mois
            </button>
          </div>
        </Modale>
      )}
      {document && <Document cloture={document} onFini={fini} />}
    </>
  )
}
