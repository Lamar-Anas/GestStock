import { nombre, dateFr } from '../format'
import { Tableau } from './ui'

const COLONNES = [
  ['Date', (m) => dateFr(m.date_mouvement), 'whitespace-nowrap tabular-nums'],
  ['Type', (m) => (
    <span className={`font-semibold ${m.type === 'entree' ? 'text-entree' : 'text-sortie'}`}>{m.type === 'entree' ? 'Entrée' : 'Sortie'}</span>
  )],
  ['Produit', (m) => <>{m.produit.nom} <span className="block text-xs text-doux">{m.produit.sku}</span></>],
  ['Quantité', (m) => `${m.type === 'entree' ? '+' : '−'}${nombre(m.quantite)}`, 'nombre font-semibold'],
  ['Motif', (m) => <span className="inline-block first-letter:uppercase">{m.motif}</span>],
  ['Fournisseur', (m) => (m.fournisseur ? <>{m.fournisseur} <span className="block text-xs text-doux">{m.reference_bon}</span></> : '—')],
  ['Saisi par', (m) => m.utilisateur],
]

export default function ListeMouvements({ sans = [], ...props }) {
  return <Tableau colonnes={COLONNES.filter(([titre]) => !sans.includes(titre))} vide="Aucun mouvement à afficher." {...props} />
}
