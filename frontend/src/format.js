export const nombre = (n) => new Intl.NumberFormat('fr-FR').format(n)

export const dirhams = (n) =>
  `${new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)} DH`

/** Accorde un mot avec sa quantité : accorder(3, 'produit') → '3 produits'. */
export const accorder = (n, mot) => `${nombre(n)} ${Math.abs(n) > 1 ? mot.replace(/\S+/g, (m) => (/[sx]$/.test(m) ? m : /(eau|eu)$/.test(m) ? `${m}x` : `${m}s`)) : mot}`

/** Quantité suivie de son unité. Les symboles (kg, L, m…) restent invariables. */
export const avecUnite = (n, unite) => (unite.length <= 2 || unite.includes(' ') ? `${nombre(n)} ${unite}` : accorder(n, unite))

/** '2026-12-14' → '14/12/2026', sans passer par Date pour éviter tout décalage horaire. */
export const dateFr = (iso) => iso.split('-').reverse().join('/')

/** Date locale au format attendu par l'API. */
const dateIso = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
export const aujourdhui = () => dateIso(new Date())

/** Horodatage de l'API → date locale 'JJ/MM/AAAA'. */
export const jourDe = (horodatage) => dateFr(dateIso(new Date(horodatage)))

/** 'Lundi 14 décembre 2026' */
export const dateLongue = () => {
  const texte = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  return texte[0].toUpperCase() + texte.slice(1)
}

/** 'Aujourd'hui à 15:20', 'Hier à 17:40' ou '02/12/2026 à 09:05'. */
export const dernierAcces = (horodatage) => {
  if (!horodatage) return 'Jamais connecté'
  const date = new Date(horodatage)
  const hier = new Date()
  hier.setDate(hier.getDate() - 1)
  const jour = { [aujourdhui()]: "Aujourd'hui", [dateIso(hier)]: 'Hier' }[dateIso(date)] ?? jourDe(horodatage)
  return `${jour} à ${date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
}

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']

/** '2026-11' → 'novembre 2026' */
export const moisFr = (cle) => `${MOIS[Number(cle.slice(5, 7)) - 1]} ${cle.slice(0, 4)}`

/** Horodatage → '15/12/2026 à 14:05' */
export const dateHeure = (horodatage) => `${jourDe(horodatage)} à ${new Date(horodatage).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`

/** Pourcentage français : 42,5 % */
export const pourcent = (n) => `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(n)} %`

export const ROLES = { admin: 'Administrateur', magasinier: 'Magasinier', comptable: 'Comptable' }

/** Numéro affiché sur le bon : la référence saisie, sinon le numéro du mouvement. */
export const referenceDe = (m) => m.reference_bon || `MVT-${String(m.id).padStart(4, '0')}`
