import {
  ArrowLeftRight, Bell, Bug, Calculator, ClipboardCheck, ClipboardList, History, House, Lock, LogOut, Menu, Moon, Package, Sun, Tag, Truck, User, Users, X,
} from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { ROLES } from '../format'
import Assistant from './Assistant'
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
  // Sur téléphone, le menu est replié derrière un bouton et se referme à chaque changement de page.
  const { pathname } = useLocation()
  const [ouvertSur, setOuvertSur] = useState(null)
  const menuOuvert = ouvertSur === pathname
  const page = liens.find(([chemin]) => (chemin === '/' ? pathname === '/' : pathname.startsWith(chemin)))

  return (
    <div className="min-h-screen lg:flex">
      <aside className="sticky top-0 z-30 flex flex-col bg-nuit text-white print:hidden lg:h-screen lg:w-56 lg:shrink-0 lg:overflow-y-auto">
        <div className="flex items-center gap-3 px-4 py-3 lg:border-b lg:border-white/10 lg:px-6 lg:py-5">
          <p className="flex items-center gap-3 text-xl font-bold">
            <Package className="size-7 text-blue-400" strokeWidth={1.75} aria-hidden="true" />GesStock
          </p>
          {page && <span className="ml-auto truncate text-sm text-white/75 lg:hidden">{page[1]}</span>}
          <button type="button" onClick={() => setOuvertSur(menuOuvert ? null : pathname)} aria-expanded={menuOuvert} aria-controls="menu-principal"
            aria-label={menuOuvert ? 'Fermer le menu' : 'Ouvrir le menu'}
            className={`relative grid size-10 shrink-0 place-items-center rounded-lg border border-white/20 hover:bg-white/10 focus-visible:outline-white lg:hidden ${page ? '' : 'ml-auto'}`}>
            {menuOuvert ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
            {!menuOuvert && alertes > 0 && <span className="absolute -top-1 -right-1 size-3 rounded-full bg-rupture ring-2 ring-nuit" aria-hidden="true" />}
          </button>
        </div>
        <div id="menu-principal"
          className={`${menuOuvert ? 'flex' : 'hidden'} max-h-[calc(100dvh-4rem)] flex-col overflow-y-auto border-t border-white/10 lg:flex lg:max-h-none lg:flex-1 lg:overflow-visible lg:border-0`}>
        <nav aria-label="Navigation principale" className="flex flex-col gap-1 px-3 py-3 lg:py-4">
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
        <div className="flex flex-wrap items-center gap-3 border-t border-white/10 px-3 py-3 lg:mt-auto lg:block lg:space-y-3 lg:py-4">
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
        </div>
      </aside>
      <main className="min-w-0 flex-1 pb-20"><Outlet /></main>
      <Assistant />
    </div>
  )
}
