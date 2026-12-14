import { useEffect, useId, useRef } from 'react'

export function Entete({ titre, children }) {
  return (
    <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-bold">{titre}</h1>
      <div className="flex flex-wrap gap-2">{children}</div>
    </header>
  )
}

const ETATS = {
  normal: ['Normal', 'bg-normal/10 text-normal'],
  faible: ['Stock faible', 'bg-faible/10 text-faible'],
  rupture: ['Rupture', 'bg-rupture/10 text-rupture'],
}

export function BadgeEtat({ etat }) {
  const [texte, style] = ETATS[etat]
  return <span className={`rounded px-2 py-1 text-xs font-semibold whitespace-nowrap ${style}`}>{texte}</span>
}

/** Quantité et jauge : le repère vertical marque le seuil d'alerte. */
export function Niveau({ produit }) {
  const { quantite_stock: quantite, seuil_alerte: seuil, etat, unite } = produit
  const echelle = Math.max(seuil * 4, 1)
  const fond = { normal: 'bg-normal', faible: 'bg-faible', rupture: 'bg-rupture' }[etat]
  return (
    <div className="w-32" title={`Seuil d'alerte : ${seuil}`}>
      <p className="tabular-nums"><strong>{quantite}</strong> <span className="text-xs text-doux">{unite}</span></p>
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
  return (
    <p role={erreur ? 'alert' : 'status'} className={`mb-4 rounded-md px-4 py-3 text-sm font-medium ${erreur ? 'bg-rupture/10 text-rupture' : 'bg-normal/10 text-normal'}`}>
      {children}
    </p>
  )
}

/** Libellé, contrôle et erreur. `options` ([valeur, texte]) donne une liste déroulante. */
export function Champ({ label, erreur, options, className = '', ...props }) {
  const id = useId()
  const commun = { id, 'aria-invalid': !!erreur, 'aria-describedby': erreur ? `${id}-erreur` : undefined, ...props }
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}{props.required && <span className="text-rupture" aria-hidden="true"> *</span>}
      </label>
      {options ? (
        <select className="champ" {...commun}>
          {options.map(([valeur, texte]) => <option key={valeur} value={valeur}>{texte}</option>)}
        </select>
      ) : (
        <input className="champ" {...commun} />
      )}
      {erreur && <p id={`${id}-erreur`} className="mt-1 text-sm text-rupture">{erreur}</p>}
    </div>
  )
}

export function Modale({ titre, onFermer, children }) {
  const ref = useRef(null)
  const id = useId()
  useEffect(() => {
    const dialogue = ref.current
    dialogue.showModal()
    return () => dialogue.close()
  }, [])
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onFermer() }}
      className="m-auto w-[min(40rem,calc(100vw-2rem))] rounded-lg p-6 text-encre backdrop:bg-encre/50">
      <h2 id={id} className="mb-4 text-lg font-bold">{titre}</h2>
      {children}
    </dialog>
  )
}

/** Tableau avec états de chargement, vide et erreur. Colonnes : [titre, rendu, classe]. */
export function Tableau({ colonnes, lignes, erreur, vide }) {
  if (erreur) return <Message type="erreur">{erreur}</Message>
  if (!lignes) return <p className="panneau p-6 text-sm text-doux">Chargement…</p>
  if (!lignes.length) return <p className="panneau p-6 text-sm text-doux">{vide}</p>
  return (
    <div className="panneau overflow-x-auto">
      <table className="tableau">
        <thead><tr>{colonnes.map(([titre, , classe]) => <th key={titre} scope="col" className={classe}>{titre}</th>)}</tr></thead>
        <tbody>
          {lignes.map((ligne) => (
            <tr key={ligne.id}>{colonnes.map(([titre, rendu, classe]) => <td key={titre} className={classe}>{rendu(ligne)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Pagination({ meta, onPage }) {
  if (!meta || meta.last_page <= 1) return null
  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center justify-between gap-3 text-sm">
      <p className="text-doux tabular-nums">Page {meta.current_page} sur {meta.last_page} · {meta.total} résultats</p>
      <div className="flex gap-2">
        <button type="button" className="bouton-neutre" disabled={meta.current_page <= 1} onClick={() => onPage(meta.current_page - 1)}>Précédent</button>
        <button type="button" className="bouton-neutre" disabled={meta.current_page >= meta.last_page} onClick={() => onPage(meta.current_page + 1)}>Suivant</button>
      </div>
    </nav>
  )
}
