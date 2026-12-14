import PageFiches from '../components/PageFiches'

export default function Utilisateurs() {
  return (
    <PageFiches
      titre="Utilisateurs"
      url="/users"
      nomDe={(u) => u.name}
      supprimable={false}
      libelles={{ ajouter: 'Ajouter un utilisateur', enregistre: 'Compte enregistré.', vide: 'Aucun utilisateur.' }}
      colonnes={[
        ['Nom', (u) => <strong>{u.name}</strong>],
        ['E-mail', (u) => u.email],
        ['Rôle', (u) => (u.role === 'admin' ? 'Administrateur' : 'Magasinier')],
        ['Compte', (u) => <span className={u.actif ? 'text-normal' : 'text-rupture'}>{u.actif ? 'Actif' : 'Désactivé'}</span>],
      ]}
      champs={(user) => [
        { name: 'name', label: 'Nom', required: true },
        { name: 'email', label: 'E-mail', type: 'email', required: true },
        { name: 'password', label: user ? 'Nouveau mot de passe (facultatif)' : 'Mot de passe', type: 'password', required: !user, autoComplete: 'new-password' },
        { name: 'role', label: 'Rôle', defaut: 'magasinier', options: [['magasinier', 'Magasinier'], ['admin', 'Administrateur']] },
        { name: 'actif', label: 'Compte', defaut: 1, options: [[1, 'Actif'], [0, 'Désactivé']] },
      ]}
    />
  )
}
