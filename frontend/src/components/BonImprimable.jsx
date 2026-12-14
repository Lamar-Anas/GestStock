import { avecUnite, dateFr, referenceDe } from '../format'
import Impression, { Infos, TableauImprime } from './Impression'

/** Bon d'un mouvement de stock. */
export default function BonImprimable({ mouvement: m, onFini }) {
  const entree = m.type === 'entree'
  return (
    <Impression titre={entree ? 'Bon de réception' : 'Bon de sortie'} onFini={onFini}>
      <Infos lignes={[
        ['Référence', referenceDe(m)],
        ['Date', dateFr(m.date_mouvement)],
        ...(entree ? [['Fournisseur', m.fournisseur ?? '—']] : []),
        ['Motif', m.motif],
        ['Responsable', m.utilisateur],
      ]} />
      <TableauImprime lignes={[m]} colonnes={[
        ['Code produit', () => m.produit.sku],
        ['Désignation', () => m.produit.nom],
        ['Quantité', () => avecUnite(m.quantite, m.produit.unite), true],
      ]} />
      <div className="mt-16 flex justify-between"><p>Signature du responsable</p><p>{entree ? 'Signature du livreur' : 'Signature du destinataire'}</p></div>
    </Impression>
  )
}
