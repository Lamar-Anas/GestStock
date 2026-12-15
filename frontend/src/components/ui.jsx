import { CircleCheck, Search, TriangleAlert } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { accorder, avecUnite } from '../format'

/** Bandeau blanc en haut de chaque page ; les actions sont passées en enfants. */
export function Entete({ titre, sousTitre, children }) {
  return (
    <header className="border-b border-trait bg-surface">
      <div className="contenu flex flex-wrap items-center justify-between gap-x-6 gap-y-3 !py-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{titre}</h1>
          {sousTitre && <p className="mt-0.5 text-sm text-doux">{sousTitre}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3">{children}</div>
      </div>
    </header>
  )
}

const TONS = {
  vert: 'bg-emerald-100 text-emerald-800',
  rouge: 'bg-red-100 text-red-700',
  ambre: 'bg-amber-100 text-amber-800',
  bleu: 'bg-blue-100 text-blue-800',
  violet: 'bg-purple-100 text-purple-800',
  gris: 'bg-slate-200/70 text-slate-800',
  rougePlein: 'bg-rupture text-white',
  ambrePlein: 'bg-faible text-white',
}

export function Pastille({ ton = 'gris', children }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${TONS[ton]}`}>{children}</span>
}

const ETATS = { normal: ['Normal', 'vert'], faible: ['Stock faible', 'ambre'], rupture: ['Rupture', 'rouge'] }

export function BadgeEtat({ etat }) {
  const [texte, ton] = ETATS[etat]
  return <Pastille ton={ton}>{texte}</Pastille>
}

/** Quantité et jauge : le repère vertical marque le seuil d'alerte. */
export function Niveau({ produit }) {
  const { quantite_stock: quantite, seuil_alerte: seuil, etat, unite } = produit
  const echelle = Math.max(seuil * 4, 1)
  const fond = { normal: 'bg-normal', faible: 'bg-faible', rupture: 'bg-rupture' }[etat]
  return (
    <div className="w-32" title={`Seuil d'alerte : ${seuil}`}>
      <p className="font-semibold tabular-nums">{avecUnite(quantite, unite)}</p>
      <div className="relative mt-1 h-1.5 rounded-full bg-trait" aria-hidden="true">
        <div className={`h-full rounded-full ${fond}`} style={{ width: `${Math.min(100, (quantite / echelle) * 100)}%` }} />
        {seuil > 0 && <div className="absolute -inset-y-0.5 left-1/4 w-0.5 bg-encre" />}
      </div>
    </div>
  )
}

export function Message({ type = 'succes', children }) {
  if (!children) return null
  const erreur = type === 'erreur'
  const Icone = erreur ? TriangleAlert : CircleCheck
  return (
    <p role={erreur ? 'alert' : 'status'}
      className={`mb-4 flex items-start gap-2 rounded-lg border px-4 py-3 text-sm font-medium ${erreur ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
      <Icone className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><span>{children}</span>
    </p>
  )
}

export function ErreurChamp({ id, children }) {
  if (!children) return null
  return (
    <p id={id} className="mt-1.5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-sm text-red-700">
      <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{children}
    </p>
  )
}

/** Libellé, contrôle et erreur. `options` ([valeur, texte]) donne une liste déroulante, `lignes` une zone de texte. */
export function Champ({ label, erreur, options, lignes, icone: Icone, suffixe, className = '', ...props }) {
  const id = useId()
  const commun = { id, 'aria-invalid': !!erreur, 'aria-describedby': erreur ? `${id}-erreur` : undefined, ...props }
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}{props.required && <span className="text-rupture" aria-hidden="true"> *</span>}
      </label>
      <div className="relative">
        {Icone && <Icone className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />}
        {options ? (
          <select className="champ" {...commun}>
            {options.map(([valeur, texte]) => <option key={valeur} value={valeur}>{texte}</option>)}
          </select>
        ) : lignes ? (
          <textarea className="champ py-2" rows={lignes} {...commun} />
        ) : (
          <input className={`champ ${Icone ? '!pl-9' : ''} ${suffixe ? '!pr-11' : ''}`} {...commun} />
        )}
        {suffixe && <div className="absolute inset-y-0 right-0 flex">{suffixe}</div>}
      </div>
      <ErreurChamp id={`${id}-erreur`}>{erreur}</ErreurChamp>
    </div>
  )
}

/** Champ de recherche : attend la fin de la frappe avant d'interroger l'API. */
export function Recherche({ texte, onChercher }) {
  const [valeur, setValeur] = useState('')
  const minuteur = useRef(null)
  useEffect(() => () => clearTimeout(minuteur.current), [])
  const changer = (e) => {
    const saisie = e.target.value
    setValeur(saisie)
    clearTimeout(minuteur.current)
    minuteur.current = setTimeout(() => onChercher(saisie), 250)
  }
  return (
    <div className="relative w-full sm:w-64">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
      <input type="search" className="champ !pl-9" placeholder={`${texte}…`} aria-label={texte} value={valeur} onChange={changer} />
    </div>
  )
}

/** Boutons à choix unique (type de mouvement, ville…). */
export function Segments({ label, valeur, options, onChange }) {
  return (
    <div role="group" aria-label={label} className="inline-flex max-w-full flex-wrap gap-1 rounded-lg bg-slate-200/60 p-1">
      {options.map(([cle, texte]) => (
        <button key={cle} type="button" aria-pressed={valeur === cle} onClick={() => onChange(cle)}
          className={`min-h-8 rounded-md px-3 text-sm ${valeur === cle ? 'bg-surface font-semibold shadow-xs' : 'text-doux hover:text-encre'}`}>
          {texte}
        </button>
      ))}
    </div>
  )
}

/** Bulle sombre affichée au-dessus du contrôle, au survol ou au clavier. */
export function Bulle({ texte, children }) {
  if (!texte) return children
  return (
    <span className="group relative inline-flex">
      {children}
      <span role="tooltip" className="pointer-events-none absolute right-0 bottom-full z-10 mb-1 hidden w-48 rounded-lg bg-nuit px-3 py-2 text-center text-xs whitespace-normal text-white shadow-lg group-focus-within:block group-hover:block">
        {texte}
      </span>
    </span>
  )
}

export function Modale({ titre, onFermer, large, children }) {
  const ref = useRef(null)
  const id = useId()
  useEffect(() => {
    const dialogue = ref.current
    dialogue.showModal()
    return () => dialogue.close()
  }, [])
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onFermer() }}
      className={`m-auto ${large ? 'w-[min(56rem,calc(100vw-2rem))]' : 'w-[min(40rem,calc(100vw-2rem))]'} max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-xl bg-surface p-4 text-encre shadow-xl backdrop:bg-nuit/60 sm:p-6`}>
      <h2 id={id} className="mb-4 text-lg font-bold">{titre}</h2>
      {children}
    </dialog>
  )
}

/** Tableau avec états de chargement, vide et erreur, à placer dans un panneau. Colonnes : [titre, rendu, classe]. */
export function Tableau({ colonnes, lignes, erreur, vide }) {
  if (erreur) return <div className="p-4 pb-0"><Message type="erreur">{erreur}</Message></div>
  if (!lignes) return <p className="p-6 text-sm text-doux">Chargement…</p>
  if (!lignes.length) return <p className="p-6 text-sm text-doux">{vide}</p>
  return (
    <div className="relative overflow-x-auto">
      <table className="tableau">
        <thead><tr>{colonnes.map(([titre, , classe]) => <th key={titre} scope="col" className={classe}>{titre}</th>)}</tr></thead>
        <tbody>
          {lignes.map((ligne) => (
            <tr key={ligne.id}>{colonnes.map(([titre, rendu, classe]) => <td key={titre} data-label={titre} className={classe}><div className="cellule">{rendu(ligne)}</div></td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Pied de tableau : résumé, puis numéros de page s'il y en a plusieurs. */
export function Pagination({ meta, onPage, resume }) {
  if (!meta?.total) return null
  const { current_page: page, last_page: derniere, from, to, total } = meta
  const debut = Math.max(1, Math.min(page - 2, derniere - 4))
  const pages = Array.from({ length: Math.min(5, derniere) }, (_, i) => debut + i)
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 rounded-b-xl border-t border-trait bg-slate-50/60 px-4 py-3 text-sm text-doux">
      {resume && <p>{resume}</p>}
      <p className="tabular-nums">Affichage de {from} à {to} sur {accorder(total, 'résultat')}</p>
      {derniere > 1 && (
        <div className="flex flex-wrap gap-1.5 text-encre">
          <button type="button" className="bouton-petit" disabled={page <= 1} onClick={() => onPage(page - 1)}>Précédent</button>
          {pages.map((n) => (
            <button key={n} type="button" aria-label={`Page ${n}`} aria-current={n === page ? 'page' : undefined} onClick={() => onPage(n)}
              className={`bouton-petit min-w-8 tabular-nums ${n === page ? '!border-marque !bg-marque !text-white' : ''}`}>{n}</button>
          ))}
          <button type="button" className="bouton-petit" disabled={page >= derniere} onClick={() => onPage(page + 1)}>Suivant</button>
        </div>
      )}
    </nav>
  )
}
