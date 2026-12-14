import { Download } from 'lucide-react'
import { useState } from 'react'
import { telecharger } from '../api/client'
import { aujourdhui } from '../format'

/** Télécharge la liste en CSV, avec les filtres affichés à l'écran. */
export default function BoutonExport({ url, nom, filtres, onErreur }) {
  const [attente, setAttente] = useState(false)
  const exporter = async () => {
    setAttente(true)
    try {
      await telecharger(url, { ...filtres, page: undefined }, `${nom}-${aujourdhui()}.csv`)
    } catch (e) {
      onErreur(e)
    } finally {
      setAttente(false)
    }
  }
  return (
    <button type="button" className="bouton-neutre" disabled={attente} onClick={exporter}>
      <Download className="size-4" aria-hidden="true" />{attente ? 'Export…' : 'Exporter en CSV'}
    </button>
  )
}
