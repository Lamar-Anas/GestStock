const CLE = 'gesstock_theme'

export const estSombre = () => document.documentElement.dataset.theme === 'sombre'

/** Change de mode, retient le choix et renvoie true si le mode est sombre. */
export function basculerTheme() {
  const theme = estSombre() ? 'clair' : 'sombre'
  document.documentElement.dataset.theme = theme
  try { localStorage.setItem(CLE, theme) } catch { /* stockage bloqué : le choix dure jusqu'au rechargement */ }
  return estSombre()
}
