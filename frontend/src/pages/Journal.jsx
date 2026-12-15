import { useState } from 'react'
import useApi from '../api/useApi'
import { Entete, Pagination, Pastille, Segments, Tableau } from '../components/ui'
import { dateHeure, ROLES } from '../format'

const CIBLES = [['', 'Tout'], ['produit', 'Produits'], ['categorie', 'Catégories'], ['fournisseur', 'Fournisseurs'], ['utilisateur', 'Utilisateurs'], ['commande', 'Commandes'], ['cloture', 'Clôtures']]
const NOMS_CIBLES = { produit: 'Produit', categorie: 'Catégorie', fournisseur: 'Fournisseur', utilisateur: 'Utilisateur', commande: 'Commande', cloture: 'Clôture' }
const ACTIONS = { creation: ['Création', 'vert'], modification: ['Modification', 'bleu'], suppression: ['Suppression', 'rouge'], reinitialisation: ['Mot de passe réinitialisé', 'violet'] }
const CHAMPS = {
  nom: 'nom', sku: 'référence', prix_achat: "prix d'achat", prix_vente: 'prix de vente', seuil_alerte: "seuil d'alerte", unite: 'unité',
  categorie_id: 'catégorie', description: 'description', telephone: 'téléphone', email: 'e-mail', adresse: 'adresse', ville: 'ville',
  contact: 'contact', image: 'image', name: 'nom', role: 'rôle', actif: 'compte actif', password: 'mot de passe', statut: 'statut', date_reception: 'date de réception',
}

const valeur = (champ, v) => {
  if (v === null || v === undefined || v === '') return '—'
  if (champ === 'actif') return v ? 'oui' : 'non'
  if (champ === 'role') return ROLES[v] ?? v
  return String(v)
}

function Changements({ ligne }) {
  if (!ligne.changements) return <span className="text-doux">—</span>
  return (
    <ul className="space-y-0.5">
      {Object.entries(ligne.changements).map(([champ, { avant, apres }]) => (
        <li key={champ}>
          <span className="text-doux">{CHAMPS[champ] ?? champ} : </span>
          {champ === 'password' ? 'modifié' : champ === 'image' ? (!avant ? 'ajoutée' : !apres ? 'retirée' : 'remplacée') : <>{valeur(champ, avant)} → <strong className="font-semibold">{valeur(champ, apres)}</strong></>}
        </li>
      ))}
    </ul>
  )
}

export default function Journal() {
  const [params, setParams] = useState({ cible: '', page: 1 })
  const { donnees, erreur } = useApi('/journal', params)

  return (
    <>
      <Entete titre="Journal des actions" sousTitre="Qui a créé, modifié ou supprimé une fiche, un compte, une commande ou une clôture" />
      <div className="contenu">
        <section className="panneau overflow-hidden">
          <div className="p-4">
            <Segments label="Type d'élément" valeur={params.cible} options={CIBLES} onChange={(cible) => setParams({ cible, page: 1 })} />
          </div>
          <Tableau lignes={donnees?.data} erreur={erreur} vide="Aucune action enregistrée."
            colonnes={[
              ['Date', (l) => dateHeure(l.created_at), 'whitespace-nowrap tabular-nums'],
              ['Utilisateur', (l) => l.user?.name ?? 'Compte supprimé'],
              ['Action', (l) => {
                const [texte, ton] = l.cible === 'cloture' && l.action === 'suppression' ? ['Réouverture', 'ambre'] : ACTIONS[l.action]
                return <Pastille ton={ton}>{texte}</Pastille>
              }],
              ['Élément', (l) => <>{l.libelle}<span className="block text-xs text-doux">{NOMS_CIBLES[l.cible] ?? l.cible}</span></>],
              ['Détail', (l) => <Changements ligne={l} />],
            ]} />
          <Pagination meta={donnees?.meta} onPage={(page) => setParams({ ...params, page })} />
        </section>
      </div>
    </>
  )
}
