import { useState } from 'react'
import useApi from '../api/useApi'
import { useAuth } from '../context/useAuth'
import Formulaire from './Formulaire'
import Suppression from './Suppression'
import { Entete, Message, Pagination, Tableau } from './ui'

/** Page de gestion commune : liste filtrée, création, modification et suppression. */
export default function PageFiches({
  titre, url, libelles, colonnes, champs, nomDe = (e) => e.nom, recherche, filtres = [],
  supprimable = true, actions, apresChangement,
}) {
  const { estAdmin } = useAuth()
  const [params, setParams] = useState({ page: 1 })
  const { donnees, erreur, recharger } = useApi(url, params)
  const [fenetre, setFenetre] = useState(null) // { type, element }
  const [succes, setSucces] = useState('')

  const filtrer = (nom, valeur) => setParams({ ...params, [nom]: valeur, page: 1 })
  const fermer = () => setFenetre(null)
  const ouvrir = (type, element = null) => { setSucces(''); setFenetre({ type, element }) }
  const termine = (message) => { fermer(); setSucces(message); recharger(); apresChangement?.() }

  const colonneActions = ['Actions', (element) => (
    <div className="flex justify-end gap-4">
      {actions?.(element)}
      {estAdmin && <button type="button" className="lien" onClick={() => ouvrir('fiche', element)}>Modifier</button>}
      {estAdmin && supprimable && <button type="button" className="lien !text-rupture" onClick={() => ouvrir('suppression', element)}>Supprimer</button>}
    </div>
  ), 'text-right']

  return (
    <>
      <Entete titre={titre}>
        {estAdmin && <button type="button" className="bouton-principal" onClick={() => ouvrir('fiche')}>{libelles.ajouter}</button>}
      </Entete>
      <Message>{succes}</Message>

      {(recherche || filtres.length > 0) && (
        <div className="mb-4 flex flex-wrap gap-3">
          {recherche && (
            <input type="search" className="champ sm:!w-72" placeholder={recherche} aria-label={recherche}
              value={params.search ?? ''} onChange={(e) => filtrer('search', e.target.value)} />
          )}
          {filtres.map(({ name, label, options }) => (
            <select key={name} className="champ sm:!w-52" aria-label={label} value={params[name] ?? ''} onChange={(e) => filtrer(name, e.target.value)}>
              {options.map(([valeur, texte]) => <option key={valeur} value={valeur}>{texte}</option>)}
            </select>
          ))}
        </div>
      )}

      <Tableau colonnes={estAdmin || actions ? [...colonnes, colonneActions] : colonnes}
        lignes={donnees?.data} erreur={erreur} vide={libelles.vide} />
      <Pagination meta={donnees?.meta} onPage={(page) => setParams({ ...params, page })} />

      {fenetre?.type === 'fiche' && (
        <Formulaire titre={fenetre.element ? `Modifier « ${nomDe(fenetre.element)} »` : libelles.ajouter}
          url={url} element={fenetre.element} champs={champs(fenetre.element)} onFermer={fermer}
          onEnregistre={() => termine(libelles.enregistre)} />
      )}
      {fenetre?.type === 'suppression' && (
        <Suppression url={`${url}/${fenetre.element.id}`} nom={nomDe(fenetre.element)} onFermer={fermer}
          onSupprime={() => {
            // Dernière ligne de la page supprimée : revenir à la page précédente.
            if (donnees.data.length === 1 && params.page > 1) setParams({ ...params, page: params.page - 1 })
            termine(libelles.supprime)
          }} />
      )}
    </>
  )
}
