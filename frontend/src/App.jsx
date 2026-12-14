import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { useAuth } from './context/useAuth'
import Commandes from './pages/Commandes'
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

export default function App() {
  return (
    <Routes>
      <Route path="/connexion" element={<Connexion />} />
      <Route element={<Protege />}>
        <Route index element={<TableauDeBord />} />
        <Route path="produits" element={<Produits />} />
        <Route path="categories" element={<Categories />} />
        <Route path="fournisseurs" element={<Fournisseurs />} />
        <Route path="mouvements" element={<Mouvements />} />
        <Route path="commandes" element={<Commandes />} />
        <Route path="inventaire" element={<Inventaire />} />
        <Route path="alertes" element={<Alertes />} />
        <Route element={<AdminSeulement />}>
          <Route path="utilisateurs" element={<Utilisateurs />} />
          <Route path="erreurs" element={<Erreurs />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
