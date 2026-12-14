export const nombre = (n) => new Intl.NumberFormat('fr-FR').format(n)

export const dirhams = (n) =>
  `${new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)} DH`

/** '2026-12-14' → '14/12/2026', sans passer par Date pour éviter tout décalage horaire. */
export const dateFr = (iso) => iso.split('-').reverse().join('/')

/** Date locale du jour au format attendu par l'API. */
export const aujourdhui = () => {
  const d = new Date()
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
}
