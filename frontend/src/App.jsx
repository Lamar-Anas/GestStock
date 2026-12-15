import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { useAuth } from './context/useAuth'
import Clotures from './pages/Clotures'
import Commandes from './pages/Commandes'
import Comptabilite from './pages/Comptabilite'
import Journal from './pages/Journal'
import { Reinitialisation } from './pages/Connexion'
import Erreurs from './pages/Erreurs'
import Inventaire from './pages/Inventaire'
import Alertes from './pages/Alertes'
import Categories from './pages/Categories'
import Connexion from './pages/Connexion'
import Fournisseurs from './pages/Fournisseurs'
import Mouvements from './pages/Mouvements'
import Produits from './pages/Produits'
import TableauDeBord from './pages/TableauDeBord'
import Utilisateurs from './pages/Utilisateurs'

function Protege() {
  const { user, pret } = useAuth()
  if (!pret) return <p className="p-8 text-doux">Chargement…</p>
  return user ? <Layout /> : <Navigate to="/connexion" replace />
}

function AdminSeulement() {
  return useAuth().estAdmin ? <Outlet /> : <Navigate to="/" replace />
}

function ComptaSeulement() {
  return useAuth().voitCompta ? <Outlet /> : <Navigate to="/" replace />
}

function Accueil() {
  return useAuth().estComptable ? <Comptabilite /> : <TableauDeBord />
}

export default function App() {
  return (
    <Routes>
      <Route path="/connexion" element={<Connexion />} />
      <Route path="/reinitialisation" element={<Reinitialisation />} />
      <Route element={<Protege />}>
        <Route index element={<Accueil />} />
        <Route path="produits" element={<Produits />} />
        <Route path="categories" element={<Categories />} />
        <Route path="fournisseurs" element={<Fournisseurs />} />
        <Route path="mouvements" element={<Mouvements />} />
        <Route path="commandes" element={<Commandes />} />
        <Route path="inventaire" element={<Inventaire />} />
        <Route path="alertes" element={<Alertes />} />
        <Route element={<ComptaSeulement />}>
          <Route path="comptabilite" element={<Comptabilite />} />
          <Route path="clotures" element={<Clotures />} />
        </Route>
        <Route element={<AdminSeulement />}>
          <Route path="utilisateurs" element={<Utilisateurs />} />
          <Route path="erreurs" element={<Erreurs />} />
          <Route path="journal" element={<Journal />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
