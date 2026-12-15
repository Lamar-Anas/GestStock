import {
  ArrowLeftRight, Bell, Bug, Calculator, ClipboardCheck, ClipboardList, History, House, Lock, LogOut, Moon, Package, Sun, Tag, Truck, User, Users,
} from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { ROLES } from '../format'
import { Vignette } from './Image'
import { basculerTheme, estSombre } from '../theme'

const LIENS = [
  ['/', 'Tableau de bord', House],
  ['/produits', 'Produits', Package],
  ['/categories', 'Catégories', Tag],
  ['/fournisseurs', 'Fournisseurs', Truck],
  ['/mouvements', 'Mouvements', ArrowLeftRight],
  ['/commandes', 'Commandes', ClipboardList],
  ['/inventaire', 'Inventaire', ClipboardCheck],
  ['/alertes', 'Alertes', Bell],
]

const LIENS_COMPTA = [
  ['/comptabilite', 'Comptabilité', Calculator],
  ['/clotures', 'Clôtures', Lock],
]

const LIENS_ADMIN = [
  ['/journal', 'Journal', History],
  ['/utilisateurs', 'Utilisateurs', Users],
  ['/erreurs', 'Erreurs', Bug],
]

function BoutonTheme() {
  const [sombre, setSombre] = useState(estSombre)
  const Icone = sombre ? Sun : Moon
  return (
    <button type="button" onClick={() => setSombre(basculerTheme())} aria-label={sombre ? 'Passer en mode clair' : 'Passer en mode sombre'}
      title={sombre ? 'Mode clair' : 'Mode sombre'}
      className="grid size-10 shrink-0 place-items-center rounded-lg border border-white/20 hover:bg-white/10 focus-visible:outline-white">
      <Icone className="size-4" aria-hidden="true" />
    </button>
  )
}

export default function Layout() {
  const { user, estAdmin, estComptable, deconnecter, alertes } = useAuth()
  // Le comptable arrive directement sur ses indicateurs.
  const liens = estComptable
    ? [['/', 'Comptabilité', Calculator], ...LIENS.slice(1), ...LIENS_COMPTA.slice(1)]
    : estAdmin ? [...LIENS, ...LIENS_COMPTA, ...LIENS_ADMIN] : LIENS

  return (
    <div className="min-h-screen lg:flex">
      <aside className="flex flex-col bg-nuit text-white lg:sticky lg:top-0 lg:h-screen lg:w-56 lg:shrink-0 lg:overflow-y-auto">
        <p className="flex items-center gap-3 px-6 pt-4 pb-2 text-xl font-bold lg:border-b lg:border-white/10 lg:py-5">
          <Package className="size-7 text-blue-400" strokeWidth={1.75} aria-hidden="true" />GesStock
        </p>
        <nav aria-label="Navigation principale" className="relative flex gap-1 overflow-x-auto px-3 py-2 lg:flex-col lg:overflow-visible lg:py-4">
          {liens.map(([chemin, nom, Icone]) => (
            <NavLink
              key={chemin}
              to={chemin}
              end={chemin === '/'}
              className={({ isActive }) =>
                `flex min-h-10 shrink-0 items-center gap-3 rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-white ${
                  isActive ? 'bg-marque text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icone className="size-[1.125rem]" aria-hidden="true" />
              {nom}
              {chemin === '/alertes' && alertes > 0 && (
                <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-rupture px-1.5 text-xs font-bold text-white tabular-nums">
                  {alertes}<span className="sr-only"> produits en alerte</span>
                </span>
              )}
              {LIENS_ADMIN.some(([c]) => c === chemin) && <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-xs text-white">Admin</span>}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-3 px-3 pb-3 lg:mt-auto lg:block lg:space-y-3 lg:border-t lg:border-white/10 lg:py-4">
          <div className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-3 py-2 lg:border lg:border-white/10 lg:bg-white/5 lg:py-3">
            {user.image_url
              ? <Vignette src={user.image_url} nom={user.name} taille="size-9" rond />
              : <span className="grid size-9 shrink-0 place-items-center rounded-full bg-blue-100 text-marque-fonce"><User className="size-5" aria-hidden="true" /></span>}
            <p className="min-w-0 text-sm font-semibold">
              {ROLES[user.role]}
              <span className="block truncate text-xs font-normal text-white/75">{user.name}</span>
            </p>
          </div>
          <div className="flex gap-2">
          <BoutonTheme />
          <button type="button" onClick={deconnecter}
            className="flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/20 px-3 text-sm font-medium whitespace-nowrap lg:px-1 hover:bg-white/10 focus-visible:outline-white lg:flex-1">
            <LogOut className="size-4" aria-hidden="true" />Se déconnecter
          </button>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1"><Outlet /></main>
    </div>
  )
}
