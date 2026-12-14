import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

const LIENS = [
  ['/', 'Tableau de bord'],
  ['/produits', 'Produits'],
  ['/categories', 'Catégories'],
  ['/fournisseurs', 'Fournisseurs'],
  ['/mouvements', 'Mouvements'],
  ['/alertes', 'Alertes'],
]

export default function Layout() {
  const { user, estAdmin, deconnecter, alertes } = useAuth()
  const liens = estAdmin ? [...LIENS, ['/utilisateurs', 'Utilisateurs']] : LIENS

  return (
    <div className="min-h-screen lg:flex">
      <aside className="flex flex-col bg-marque-fonce text-white lg:sticky lg:top-0 lg:h-screen lg:w-56 lg:shrink-0">
        <p className="px-5 pt-4 text-xl font-bold lg:py-6">GesStock</p>
        <nav className="flex gap-1 overflow-x-auto px-3 py-2 lg:flex-col lg:overflow-visible">
          {liens.map(([chemin, nom]) => (
            <NavLink
              key={chemin}
              to={chemin}
              end={chemin === '/'}
              className={({ isActive }) =>
                `flex min-h-10 items-center justify-between gap-2 rounded-md px-3 text-sm whitespace-nowrap focus-visible:outline-white ${
                  isActive ? 'bg-white font-semibold text-marque-fonce' : 'text-white/85 hover:bg-white/10'
                }`
              }
            >
              {nom}
              {chemin === '/alertes' && alertes > 0 && (
                <span className="rounded-full bg-rupture px-2 py-0.5 text-xs font-bold text-white tabular-nums">
                  {alertes}<span className="sr-only"> produits en alerte</span>
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center justify-between gap-3 px-5 pb-3 text-sm lg:mt-auto lg:block lg:pb-5">
          <p>
            <span className="font-semibold">{user.name}</span>
            <span className="block text-xs text-white/70">{estAdmin ? 'Administrateur' : 'Magasinier'}</span>
          </p>
          <button type="button" onClick={deconnecter} className="min-h-10 text-white/85 underline hover:text-white focus-visible:outline-white">
            Se déconnecter
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-6xl"><Outlet /></div>
      </main>
    </div>
  )
}
