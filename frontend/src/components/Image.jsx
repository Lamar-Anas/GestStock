import { ImagePlus, Trash2 } from 'lucide-react'
import { useEffect, useId, useMemo, useState } from 'react'
import { ErreurChamp } from './ui'

const TYPES = ['image/jpeg', 'image/png', 'image/webp']
const TAILLE_MAX = 2 * 1024 * 1024 // la même limite que l'API

const initiales = (nom = '') => nom.split(/\s+/).filter(Boolean).slice(0, 2).map((mot) => mot[0]).join('').toUpperCase() || '?'

function Image({ src, nom, taille, rond }) {
  const [panne, setPanne] = useState(false)
  const forme = rond ? 'rounded-full' : 'rounded-lg'
  if (src && !panne) {
    // alt vide : le nom est écrit juste à côté de l'image.
    return <img src={src} alt="" loading="lazy" onError={() => setPanne(true)} className={`${taille} ${forme} shrink-0 border border-trait bg-white object-cover`} />
  }
  return (
    <span aria-hidden="true" className={`${taille} ${forme} grid shrink-0 place-items-center bg-blue-100 text-sm font-semibold text-blue-800`}>
      {initiales(nom)}
    </span>
  )
}

/** Image d'une fiche, ou ses initiales s'il n'y en a pas (ou si elle ne se charge pas). */
export function Vignette({ src, nom, taille = 'size-10', rond = false }) {
  return <Image key={src ?? ''} src={src} nom={nom} taille={taille} rond={rond} />
}

/**
 * Choix de l'image dans un formulaire.
 * valeur : undefined = inchangée, File = nouvelle image, null = image retirée.
 */
export function ChampImage({ actuelle, nom, valeur, onChange, rond, className = '' }) {
  const id = useId()
  const [erreur, setErreur] = useState('')
  const apercu = useMemo(() => (valeur instanceof File ? URL.createObjectURL(valeur) : null), [valeur])
  useEffect(() => () => { if (apercu) URL.revokeObjectURL(apercu) }, [apercu])
  const src = apercu ?? (valeur === null ? null : actuelle)

  const choisir = (e) => {
    const fichier = e.target.files[0]
    e.target.value = '' // pour pouvoir choisir à nouveau le même fichier
    if (!fichier) return
    if (!TYPES.includes(fichier.type)) return setErreur("L'image doit être au format JPG, PNG ou WebP.")
    if (fichier.size > TAILLE_MAX) return setErreur("L'image ne doit pas dépasser 2 Mo.")
    setErreur('')
    onChange(fichier)
  }

  return (
    <div className={className}>
      <p className="mb-1.5 text-sm font-medium">Image (facultatif)</p>
      <div className="flex items-center gap-4">
        <Vignette src={src} nom={nom} taille="size-20" rond={rond} />
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap gap-2">
            <label className="bouton-petit cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-marque">
              <ImagePlus className="size-3.5" aria-hidden="true" />{src ? "Changer l'image" : 'Choisir une image'}
              <input type="file" accept={TYPES.join(',')} className="sr-only" onChange={choisir}
                aria-describedby={`${id}-aide${erreur ? ` ${id}-erreur` : ''}`} />
            </label>
            {src && (
              <button type="button" className="bouton-petit !text-rupture" onClick={() => { setErreur(''); onChange(actuelle ? null : undefined) }}>
                <Trash2 className="size-3.5" aria-hidden="true" />Retirer l'image
              </button>
            )}
          </div>
          <p id={`${id}-aide`} className="text-xs text-doux">JPG, PNG ou WebP, 2 Mo au plus.</p>
          <ErreurChamp id={`${id}-erreur`}>{erreur}</ErreurChamp>
        </div>
      </div>
    </div>
  )
}
