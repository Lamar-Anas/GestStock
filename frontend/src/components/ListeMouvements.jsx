import { Printer } from 'lucide-react'
import { avecUnite, dateFr, referenceDe } from '../format'
import { Pastille, Tableau } from './ui'

const COLONNES = [
  ['Date', (m) => dateFr(m.date_mouvement), 'whitespace-nowrap tabular-nums'],
  ['Type', (m) => (m.type === 'entree' ? <Pastille ton="vert">Entrée</Pastille> : <Pastille ton="rouge">Sortie</Pastille>)],
  ['Produit', (m) => <>{m.produit.nom} <span className="whitespace-nowrap text-doux">({m.produit.sku})</span></>],
  ['Quantité', (m) => (
    <span className={`font-medium ${m.type === 'entree' ? 'text-entree' : 'text-sortie'}`}>
      {m.type === 'entree' ? '+' : '−'}{avecUnite(m.quantite, m.produit.unite)}
    </span>
  ), 'tabular-nums whitespace-nowrap'],
  ['Motif', (m) => <span className="inline-block first-letter:uppercase">{m.motif}</span>],
  ['Fournisseur', (m) => m.fournisseur ?? '—'],
  ['Saisi par', (m) => m.utilisateur],
]

/** `sans` retire des colonnes ; `onImprimer` ajoute la référence et le bouton d'impression du bon. */
export default function ListeMouvements({ sans = [], onImprimer, ...props }) {
  const colonnes = COLONNES.filter(([titre]) => !sans.includes(titre))
  if (onImprimer) {
    colonnes.push(
      ['BL / Référence', referenceDe, 'whitespace-nowrap'],
      ['Actions', (m) => (
        <button type="button" className="bouton-petit" onClick={() => onImprimer(m)}>
          <Printer className="size-3.5" aria-hidden="true" />Imprimer BL
        </button>
      )],
    )
  }
  return <Tableau colonnes={colonnes} vide="Aucun mouvement à afficher." {...props} />
}
