import { avecUnite, dateFr, dirhams } from '../format'
import Impression, { Infos, TableauImprime } from './Impression'

export default function BonCommande({ commande: c, onFini }) {
  return (
    <Impression titre="Bon de commande" onFini={onFini}>
      <Infos lignes={[
        ['Référence', c.reference],
        ['Date', dateFr(c.date_commande)],
        ['Fournisseur', c.fournisseur.nom],
        ['Téléphone', c.fournisseur.telephone],
        ['Adresse', [c.fournisseur.adresse, c.fournisseur.ville].filter(Boolean).join(', ') || '—'],
        ['Responsable', c.utilisateur],
      ]} />
      <TableauImprime lignes={c.lignes} colonnes={[
        ['Code produit', (l) => l.sku],
        ['Désignation', (l) => l.nom],
        ['Quantité', (l) => avecUnite(l.quantite, l.unite), true],
        ['Prix unitaire', (l) => dirhams(l.prix_unitaire), true],
        ['Montant', (l) => dirhams(l.quantite * l.prix_unitaire), true],
      ]} />
      <p className="mt-4 text-right font-bold">Total : {dirhams(c.total)}</p>
      <p className="mt-16">Signature du responsable</p>
    </Impression>
  )
}
