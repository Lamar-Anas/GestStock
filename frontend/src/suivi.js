import api, { jeton } from './api/client'

/** Envoie une erreur JavaScript au journal de l'API (page Erreurs). */
export function signalerErreur(erreur) {
  // Les erreurs réseau sont déjà affichées à l'utilisateur et notées côté API.
  if (!jeton.lire() || erreur?.isAxiosError) return
  const ligne = erreur?.stack?.split('\n').find((l) => l.includes('.js')) ?? ''
  api.post('/erreurs', {
    type: String(erreur?.name ?? 'Erreur').slice(0, 150),
    message: String(erreur?.message || erreur || 'Erreur inconnue').slice(0, 1000),
    emplacement: ligne.replace(location.origin, '').trim().slice(0, 255),
    page: location.pathname.slice(0, 255),
  }).catch(() => {})
}

export function surveillerErreurs() {
  window.addEventListener('error', (e) => e.error && signalerErreur(e.error))
  window.addEventListener('unhandledrejection', (e) => signalerErreur(e.reason))
}
