import { LayoutGrid, Pencil, Plus, Rows3, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { lireErreur } from '../api/client'
import useApi from '../api/useApi'
import { useAuth } from '../context/useAuth'
import Formulaire from './Formulaire'
import Suppression from './Suppression'
import { Bulle, Entete, Message, Pagination, Recherche, Tableau } from './ui'

/**
 * Page de gestion commune : liste filtrée, création, modification et suppression.
 * Les emplacements (haut, outilsEntete, barre, entete, resume, lateral) reçoivent { donnees, params, filtrer, termine, echouer }.
 * Avec « carte », la liste s'affiche aussi en grille de cartes : carte(element, outils, boutons).
 */
export default function PageFiches({
  titre, sousTitre, url, libelles, colonnes, champs, nomDe = (e) => e.nom, recherche,
  haut, outilsEntete, barre, entete, resume, lateral, bas,
  supprimable = true, blocage, actions, onAjouter, apresChangement, image, carte,
}) {
  const { estAdmin } = useAuth()
  const [params, setParams] = useState({ page: 1 })
  const { donnees, erreur, recharger } = useApi(url, params)
  const [fenetre, setFenetre] = useState(null) // { type, element }
  const [message, setMessage] = useState({ type: 'succes', texte: '' })
  // Choix d'affichage retenu d'une visite à l'autre.
  const cleVue = `vue:${url}`
  const [vue, setVue] = useState(() => (carte ? localStorage.getItem(cleVue) ?? 'cartes' : 'tableau'))
  const changerVue = (v) => { setVue(v); localStorage.setItem(cleVue, v) }

  const filtrer = (nom, valeur) => setParams((p) => ({ ...p, [nom]: valeur, page: 1 }))
  const fermer = () => setFenetre(null)
  const ouvrir = (type, element = null) => { setMessage({ texte: '' }); setFenetre({ type, element }) }
  // probleme : la fiche est enregistrée, mais pas son image.
  const termine = (texte, probleme) => {
    fermer()
    setMessage(probleme ? { type: 'erreur', texte: probleme } : { type: 'succes', texte })
    recharger()
    apresChangement?.()
  }
  const echouer = (e) => {
    const { message: texte, champs: details } = lireErreur(e)
    setMessage({ type: 'erreur', texte: Object.values(details)[0] ?? texte })
  }
  const outils = { donnees, params, filtrer, termine, echouer }

  const boutons = (element) => {
    const motif = supprimable && blocage?.(element)
    return (
      <div className="flex flex-wrap gap-2">
        {actions?.(element, outils)}
        {estAdmin && (
          <button type="button" className="bouton-petit" onClick={() => ouvrir('fiche', element)}>
            <Pencil className="size-3.5" aria-hidden="true" />Modifier
          </button>
        )}
        {estAdmin && supprimable && (
          <Bulle texte={motif && `Impossible de supprimer : ${motif}`}>
            <button type="button" className="bouton-petit !text-rupture" onClick={() => ouvrir('suppression', element)}>
              <Trash2 className="size-3.5" aria-hidden="true" />Supprimer
            </button>
          </Bulle>
        )}
      </div>
    )
  }
  const colonneActions = ['Actions', boutons]
  const toutes = [...colonnes.map(([nom, rendu, classe]) => [nom, (l) => rendu(l, outils), classe]), ...(estAdmin || actions ? [colonneActions] : [])]

  const liste = (
    <section className="panneau min-w-0 self-start overflow-hidden">
      {entete?.(outils)}
      {carte && (
        <div className="flex items-center justify-end gap-1 border-b border-trait px-4 py-2" role="group" aria-label="Affichage">
          {[['cartes', 'Cartes', LayoutGrid], ['tableau', 'Tableau', Rows3]].map(([v, nom, Icone]) => (
            <button key={v} type="button" aria-pressed={vue === v} onClick={() => changerVue(v)}
              className={`flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium ${vue === v ? 'bg-blue-50 text-marque' : 'text-doux hover:bg-slate-100'}`}>
              <Icone className="size-4" aria-hidden="true" />{nom}
            </button>
          ))}
        </div>
      )}
      {vue === 'cartes' && donnees?.data?.length
        ? <ul className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {donnees.data.map((element) => <li key={element.id} className="flex">{carte(element, outils, estAdmin || actions ? boutons(element) : null)}</li>)}
          </ul>
        : <Tableau colonnes={toutes} lignes={donnees?.data} erreur={erreur} vide={libelles.vide} />}
      <Pagination meta={donnees?.meta} resume={donnees && resume?.(outils)} onPage={(page) => setParams({ ...params, page })} />
    </section>
  )

  return (
    <>
      <Entete titre={titre} sousTitre={sousTitre}>
        {recherche && <Recherche texte={recherche} onChercher={(texte) => filtrer('search', texte)} />}
        {outilsEntete?.(outils)}
        {estAdmin && (
          <button type="button" className="bouton-principal" onClick={onAjouter ?? (() => ouvrir('fiche'))}>
            <Plus className="size-4" aria-hidden="true" />{libelles.ajouter}
          </button>
        )}
      </Entete>

      <div className="contenu">
        <Message type={message.type}>{message.texte}</Message>
        {haut?.(outils)}
        {barre && <div className="panneau mb-5 flex flex-wrap items-center gap-3 p-4">{barre(outils)}</div>}
        {lateral && estAdmin
          ? <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">{liste}{lateral(outils)}</div>
          : liste}
        {bas}
      </div>

      {fenetre?.type === 'fiche' && (
        <Formulaire titre={fenetre.element ? `Modifier « ${nomDe(fenetre.element)} »` : libelles.ajouter}
          url={url} element={fenetre.element} champs={champs(fenetre.element)} onFermer={fermer} image={image}
          onEnregistre={(probleme) => termine(libelles.enregistre, probleme)} />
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
