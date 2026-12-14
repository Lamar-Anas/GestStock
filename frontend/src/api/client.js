import axios from 'axios'

const CLE_JETON = 'gesstock_token'

export const jeton = {
  lire: () => localStorage.getItem(CLE_JETON),
  garder: (valeur) => localStorage.setItem(CLE_JETON, valeur),
  effacer: () => localStorage.removeItem(CLE_JETON),
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000/api',
  headers: { Accept: 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = jeton.lire()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Jeton expiré ou compte désactivé : AuthContext écoute cet événement et renvoie à la connexion.
api.interceptors.response.use(
  (reponse) => reponse,
  (erreur) => {
    if (erreur.response?.status === 401 && erreur.config.url !== '/login') {
      jeton.effacer()
      window.dispatchEvent(new Event('session-expiree'))
    }
    return Promise.reject(erreur)
  },
)

/** Traduit une erreur Axios en { message, champs } affichable. */
export function lireErreur(erreur) {
  const reponse = erreur.response
  if (!reponse) return { message: "L'API ne répond pas. Vérifiez que le serveur Laravel est démarré.", champs: {} }
  if (reponse.status === 429) return { message: 'Trop de tentatives. Réessayez dans une minute.', champs: {} }
  if (reponse.status >= 500) return { message: 'Le serveur a rencontré une erreur. Réessayez.', champs: {} }

  const champs = Object.fromEntries(
    Object.entries(reponse.data.errors ?? {}).map(([nom, messages]) => [nom, messages[0]]),
  )
  const message = Object.keys(champs).length ? 'Corrigez les champs signalés.' : reponse.data.message
  return { message, champs }
}

export default api
