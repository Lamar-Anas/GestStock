import { useEffect } from 'react'
import { createPortal } from 'react-dom'

/** Document imprimable : ouvre la fenêtre d'impression, puis se retire. */
export default function Impression({ titre, onFini, children }) {
  useEffect(() => {
    window.addEventListener('afterprint', onFini)
    const attente = setTimeout(() => window.print())
    return () => { clearTimeout(attente); window.removeEventListener('afterprint', onFini) }
  }, [onFini])

  return createPortal(
    <article className="impression text-sm text-black">
      <header className="mb-6 flex items-end justify-between border-b-2 border-black pb-4">
        <p className="text-2xl font-bold">GesStock</p>
        <h1 className="text-xl font-bold">{titre}</h1>
      </header>
      {children}
    </article>,
    document.body,
  )
}

export function Infos({ lignes }) {
  return (
    <dl className="mb-6 grid grid-cols-[8rem_1fr] gap-y-2">
      {lignes.map(([nom, valeur]) => <div key={nom} className="contents"><dt>{nom}</dt><dd className="font-semibold first-letter:uppercase">{valeur}</dd></div>)}
    </dl>
  )
}

/** Colonnes : [titre, rendu, alignée à droite]. */
export function TableauImprime({ colonnes, lignes }) {
  return (
    <table className="w-full border-collapse text-left">
      <thead><tr>{colonnes.map(([titre, , droite]) => <th key={titre} className={`border border-black px-2 py-1.5 ${droite ? 'text-right' : ''}`}>{titre}</th>)}</tr></thead>
      <tbody>
        {lignes.map((ligne) => (
          <tr key={ligne.id} className="break-inside-avoid">
            {colonnes.map(([titre, rendu, droite]) => <td key={titre} className={`border border-black px-2 py-1 ${droite ? 'text-right whitespace-nowrap tabular-nums' : ''}`}>{rendu(ligne)}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
