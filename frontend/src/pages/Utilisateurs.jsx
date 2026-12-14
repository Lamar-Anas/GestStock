import { Lock, LockOpen, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import api from '../api/client'
import PageFiches from '../components/PageFiches'
import { Pastille } from '../components/ui'
import { useAuth } from '../context/useAuth'
import { accorder, dernierAcces, jourDe } from '../format'

const initiales = (nom) => nom.split(/\s+/).slice(0, 2).map((mot) => mot[0]).join('').toUpperCase()

export default function Utilisateurs() {
  const { user, rafraichirUtilisateur } = useAuth()
  // Un administrateur ne peut pas désactiver son propre compte ; l'API le refuse aussi.
  const moi = (u) => u.id === user.id
  // Liste en cours de modification : bloque les boutons jusqu'à l'arrivée de la liste à jour.
  const [enAttente, setEnAttente] = useState(null)
  const bloque = (u, { donnees }) => moi(u) || enAttente === donnees

  const basculer = async (u, { donnees, termine, echouer }) => {
    setEnAttente(donnees)
    try {
      await api.put(`/users/${u.id}`, { name: u.name, email: u.email, role: u.role, actif: u.actif ? 0 : 1 })
      termine(`Compte de ${u.name} ${u.actif ? 'désactivé' : 'activé'}.`)
    } catch (e) {
      setEnAttente(null)
      echouer(e)
    }
  }
  const interdit = (u) => (moi(u) ? 'Vous ne pouvez pas désactiver votre propre compte' : undefined)

  return (
    <PageFiches
      titre="Gestion des utilisateurs"
      sousTitre="Administrateurs et magasiniers autorisés à accéder à GesStock"
      url="/users"
      nomDe={(u) => u.name}
      recherche="Rechercher un utilisateur"
      supprimable={false}
      apresChangement={rafraichirUtilisateur}
      libelles={{ ajouter: 'Ajouter un utilisateur', enregistre: 'Compte enregistré.', vide: 'Aucun utilisateur trouvé.' }}
      haut={() => (
        <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-1.5 text-sm font-medium text-blue-800">
          <Lock className="size-4" aria-hidden="true" />Rôle Administrateur requis pour la gestion des comptes
        </p>
      )}
      colonnes={[
        ['Utilisateur', (u) => (
          <div className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-blue-100 text-sm font-semibold text-blue-800" aria-hidden="true">{initiales(u.name)}</span>
            <p><strong className="font-semibold">{u.name}</strong> <span className="block text-xs text-doux">Créé le {jourDe(u.created_at)}</span></p>
          </div>
        )],
        ['Adresse e-mail', (u) => u.email],
        ['Rôle', (u) => (u.role === 'admin' ? <Pastille ton="bleu">Administrateur</Pastille> : <Pastille ton="violet">Magasinier</Pastille>)],
        ['Statut du compte', (u, outils) => (
          <div className="flex items-center gap-2">
            <button type="button" role="switch" aria-checked={u.actif} aria-label={`Compte de ${u.name} actif`}
              disabled={bloque(u, outils)} title={interdit(u)} onClick={() => basculer(u, outils)}
              className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${u.actif ? 'justify-end bg-entree' : 'bg-slate-500'}`}>
              <span className="size-4 rounded-full bg-white" />
            </button>
            <span className={u.actif ? 'text-entree' : 'text-doux'}>{u.actif ? 'Actif' : 'Désactivé'}</span>
          </div>
        )],
        ['Dernier accès', (u) => dernierAcces(u.derniere_connexion), 'whitespace-nowrap'],
      ]}
      actions={(u, outils) => {
        const Icone = u.actif ? Lock : LockOpen
        return (
          <button type="button" className="bouton-petit order-last" disabled={bloque(u, outils)} title={interdit(u)} onClick={() => basculer(u, outils)}>
            <Icone className="size-3.5" aria-hidden="true" />{u.actif ? 'Désactiver' : 'Activer'}
          </button>
        )
      }}
      resume={({ donnees: { stats } }) => [
        accorder(stats.admins + stats.magasiniers, 'utilisateur'),
        accorder(stats.admins, 'administrateur'),
        accorder(stats.magasiniers, 'magasinier'),
      ].join(' • ')}
      bas={(
        <div className="panneau mt-6 ml-auto flex max-w-sm gap-3 p-4">
          <ShieldCheck className="size-6 shrink-0 text-marque" aria-hidden="true" />
          <p className="text-sm font-semibold">Les rôles sont vérifiés deux fois
            <span className="block font-normal text-doux">Par l'interface, puis par l'API à chaque requête.</span></p>
        </div>
      )}
      champs={(u) => [
        { name: 'name', label: 'Nom', required: true },
        { name: 'email', label: 'E-mail', type: 'email', required: true },
        { name: 'password', label: u ? 'Nouveau mot de passe (facultatif)' : 'Mot de passe', type: 'password', required: !u, autoComplete: 'new-password' },
        { name: 'role', label: 'Rôle', defaut: 'magasinier', options: [['magasinier', 'Magasinier'], ['admin', 'Administrateur']] },
        { name: 'actif', label: 'Compte', defaut: 1, options: [[1, 'Actif'], [0, 'Désactivé']] },
      ]}
    />
  )
}
