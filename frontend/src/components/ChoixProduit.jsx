import { Search, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import useApi from '../api/useApi'
import { avecUnite } from '../format'
import { Vignette } from './Image'
import { ErreurChamp } from './ui'

/**
 * Choix d'un produit par recherche : l'API renvoie 8 résultats au plus, jamais tout le catalogue.
 * Clavier : flèches pour parcourir, Entrée pour choisir, Échap pour fermer.
 */
export default function ChoixProduit({ label, produit, onChange, erreur, required, vide = 'Nom ou référence…', className = '' }) {
  const id = useId()
  const minuteur = useRef(null)
  const [ouvert, setOuvert] = useState(false)
  const [texte, setTexte] = useState('')
  const [recherche, setRecherche] = useState('')
  const [actif, setActif] = useState(0)
  const { donnees, erreur: panne } = useApi(ouvert ? '/produits' : null, { search: recherche, per_page: 8 })
  const resultats = donnees?.data ?? []

  useEffect(() => () => clearTimeout(minuteur.current), [])

  const ouvrir = () => { if (!ouvert) { setTexte(''); setRecherche(''); setActif(0); setOuvert(true) } }
  const saisir = (e) => {
    const valeur = e.target.value
    setOuvert(true)
    setTexte(valeur)
    clearTimeout(minuteur.current)
    minuteur.current = setTimeout(() => { setRecherche(valeur); setActif(0) }, 250)
  }
  const fermer = () => { clearTimeout(minuteur.current); setOuvert(false) }
  const choisir = (p) => { onChange(p); fermer() }
  const clavier = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!ouvert) return ouvrir()
      if (resultats.length) setActif((actif + (e.key === 'ArrowDown' ? 1 : -1) + resultats.length) % resultats.length)
    } else if (e.key === 'Enter' && ouvert) {
      e.preventDefault()
      // Pendant la frappe, la liste affichée est encore celle de la recherche précédente.
      if (texte === recherche && resultats[actif]) choisir(resultats[actif])
    } else if (e.key === 'Escape' && ouvert) {
      e.preventDefault()
      fermer()
    }
  }

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}{required && <span className="text-rupture" aria-hidden="true"> *</span>}
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
        <input id={id} role="combobox" autoComplete="off" className="champ truncate !px-9" placeholder={vide}
          aria-expanded={ouvert} aria-controls={`${id}-liste`} aria-autocomplete="list" aria-invalid={!!erreur} aria-required={required}
          aria-describedby={erreur ? `${id}-erreur` : undefined}
          aria-activedescendant={ouvert && resultats[actif] ? `${id}-${resultats[actif].id}` : undefined}
          value={ouvert ? texte : produit ? `${produit.nom} (${produit.sku})` : ''}
          onFocus={ouvrir} onClick={ouvrir} onBlur={fermer} onChange={saisir} onKeyDown={clavier} />
        {produit && !ouvert && (
          <button type="button" aria-label={`Retirer ${produit.nom}`} onClick={() => onChange(null)}
            className="absolute inset-y-0 right-0 grid w-9 place-items-center rounded-lg text-slate-500 hover:text-encre"><X className="size-4" aria-hidden="true" /></button>
        )}
        {ouvert && (
          <ul id={`${id}-liste`} role="listbox" aria-label={label}
            className="absolute z-20 mt-1 max-h-72 w-full min-w-64 overflow-y-auto rounded-lg border border-trait bg-surface p-1 text-sm shadow-lg">
            {resultats.map((p, i) => (
              <li key={p.id} id={`${id}-${p.id}`} role="option" aria-selected={i === actif}
                onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActif(i)} onClick={() => choisir(p)}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 ${i === actif ? 'bg-slate-100' : ''}`}>
                <span className="flex items-center gap-2.5">
                  <Vignette src={p.image_url} nom={p.nom} taille="size-8" />
                  <span>{p.nom} <span className="block text-xs text-doux">{p.sku}</span></span>
                </span>
                <span className="shrink-0 text-xs text-doux tabular-nums">{avecUnite(p.quantite_stock, p.unite)}</span>
              </li>
            ))}
            {!resultats.length && <li className="px-3 py-2 text-doux">{panne ?? (donnees ? 'Aucun produit trouvé.' : 'Recherche…')}</li>}
          </ul>
        )}
      </div>
      <ErreurChamp id={`${id}-erreur`}>{erreur}</ErreurChamp>
    </div>
  )
}
