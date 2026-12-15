import { useCallback, useEffect, useState } from 'react'
import api, { jeton } from '../api/client'
import { AuthContext } from './useAuth'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [pret, setPret] = useState(!jeton.lire())
  const [alertes, setAlertes] = useState(0)

  useEffect(() => {
    const expirer = () => setUser(null)
    window.addEventListener('session-expiree', expirer)
    if (jeton.lire()) {
      api.get('/me').then(({ data }) => setUser(data.data)).catch(() => {}).finally(() => setPret(true))
    }
    return () => window.removeEventListener('session-expiree', expirer)
  }, [])

  // BF-17 : compteur d'alertes de la navigation, rafraîchi après chaque changement de stock.
  const rafraichirAlertes = useCallback(
    () => api.get('/alertes').then(({ data }) => setAlertes(data.data.length)).catch(() => {}),
    [],
  )

  useEffect(() => {
    if (user) rafraichirAlertes()
  }, [user, rafraichirAlertes])

  const connecter = async (identifiants, souvenir) => {
    const { data } = await api.post('/login', identifiants)
    jeton.garder(data.token, souvenir)
    setUser(data.user)
  }

  const rafraichirUtilisateur = () => api.get('/me').then(({ data }) => setUser(data.data)).catch(() => {})

  const deconnecter = async () => {
    await api.post('/logout').catch(() => {})
    jeton.effacer()
    setUser(null)
  }

  const valeur = {
    user, pret, connecter,
    estAdmin: user?.role === 'admin',
    estComptable: user?.role === 'comptable',
    // Le comptable consulte tout mais ne change jamais le stock.
    peutStock: user?.role === 'admin' || user?.role === 'magasinier',
    voitCompta: user?.role === 'admin' || user?.role === 'comptable', deconnecter, rafraichirUtilisateur, alertes, rafraichirAlertes,
  }
  return <AuthContext.Provider value={valeur}>{children}</AuthContext.Provider>
}
