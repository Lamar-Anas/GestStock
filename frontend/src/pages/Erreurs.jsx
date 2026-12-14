import { Check, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import api, { lireErreur } from '../api/client'
import useApi from '../api/useApi'
import { Entete, Message, Pagination, Pastille, Segments, Tableau } from '../components/ui'
import { dernierAcces } from '../format'

export default function Erreurs() {
  const [params, setParams] = useState({ resolue: 0, page: 1 })
  const [panne, setPanne] = useState('')
  const { donnees, erreur, recharger } = useApi('/erreurs', params)

  const changer = async (e) => {
    setPanne('')
    try {
      await api.patch(`/erreurs/${e.id}`, { resolue: !e.resolue })
      recharger()
    } catch (err) {
      setPanne(lireErreur(err).message)
    }
  }

  return (
    <>
      <Entete titre="Suivi des erreurs" sousTitre="Pannes de l'API et de l'interface, les répétitions sont regroupées">
        <Segments label="Statut" valeur={params.resolue} options={[[0, 'À traiter'], [1, 'Résolues']]} onChange={(resolue) => setParams({ resolue, page: 1 })} />
      </Entete>
      <div className="contenu">
        <Message type="erreur">{panne}</Message>
        <section className="panneau overflow-hidden">
          <Tableau lignes={donnees?.data} erreur={erreur} vide={params.resolue ? 'Aucune erreur résolue.' : 'Aucune erreur à traiter.'}
            colonnes={[
              ['Dernière fois', (e) => dernierAcces(e.derniere_fois), 'whitespace-nowrap'],
              ['Source', (e) => <Pastille ton={e.source === 'api' ? 'violet' : 'bleu'}>{e.source === 'api' ? 'API' : 'Interface'}</Pastille>],
              ['Erreur', (e) => (
                <div className="max-w-xl break-words">
                  <strong className="font-semibold">{e.type}</strong> : {e.message}
                  {e.emplacement && <span className="block text-xs text-doux">{e.emplacement}</span>}
                </div>
              )],
              ['Page', (e) => e.page ?? '—'],
              ['Utilisateur', (e) => e.user?.name ?? '—'],
              ['Fois', (e) => e.occurrences, 'nombre'],
              ['Actions', (e) => (
                <button type="button" className="bouton-petit" onClick={() => changer(e)}>
                  {e.resolue ? <><RotateCcw className="size-3.5" aria-hidden="true" />Rouvrir</> : <><Check className="size-3.5" aria-hidden="true" />Marquer résolue</>}
                </button>
              )],
            ]} />
          <Pagination meta={donnees?.meta} onPage={(page) => setParams({ ...params, page })} />
        </section>
      </div>
    </>
  )
}
