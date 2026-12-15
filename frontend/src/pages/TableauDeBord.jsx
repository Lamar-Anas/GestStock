import { Bell, Package, SquareMinus, SquarePlus, Truck, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import useApi from '../api/useApi'
import ListeMouvements from '../components/ListeMouvements'
import { Entete, Message, Pastille } from '../components/ui'
import { accorder, dateFr, dateLongue, dirhams, nombre } from '../format'

function Graphique({ jours, donnees }) {
  const total = (cle) => donnees.reduce((somme, jour) => somme + jour[cle], 0)
  const axe = { tickLine: false, tick: { fill: 'var(--color-doux)', fontSize: 12 } }
  return (
    <section className="panneau min-w-0 p-5">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold">Évolution des mouvements (entrées et sorties)</h2>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-doux">
          {[['entrees', 'Entrées', 'bg-graphe-entrees'], ['sorties', 'Sorties', 'bg-graphe-sorties']].map(([cle, texte, fond]) => (
            <li key={cle} className="flex items-center gap-2 tabular-nums">
              <span className={`size-3 rounded-sm ${fond}`} aria-hidden="true" />{texte} ({accorder(total(cle), 'unité')})
            </li>
          ))}
        </ul>
      </div>
      <div className="h-64" role="img" aria-label={`Sur ${jours} jours : ${total('entrees')} unités entrées et ${total('sorties')} unités sorties`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={donnees} barGap={2} barCategoryGap="25%" margin={{ top: 4, right: 0, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke="var(--color-trait)" />
            <XAxis dataKey="date" tickFormatter={(d) => dateFr(d).slice(0, 5)} minTickGap={16} axisLine={{ stroke: 'var(--color-trait)' }} {...axe} />
            <YAxis allowDecimals={false} axisLine={false} {...axe} />
            <Tooltip labelFormatter={dateFr} cursor={{ fill: 'var(--color-fond)' }} itemStyle={{ color: 'var(--color-encre)' }}
              contentStyle={{ backgroundColor: 'var(--color-surface)', borderRadius: 8, borderColor: 'var(--color-trait)', fontSize: 14 }} />
            <Bar name="Entrées" dataKey="entrees" fill="var(--color-graphe-entrees)" radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />
            <Bar name="Sorties" dataKey="sorties" fill="var(--color-graphe-sorties)" radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}

export function Carte({ icone: Icone, teinte, nom, valeur, lien, badge, children }) {
  return (
    <div className="panneau p-5">
      <span className={`mb-4 grid size-9 place-items-center rounded-lg ${teinte}`}><Icone className="size-5" aria-hidden="true" /></span>
      <h2 className="text-sm font-medium">{lien ? <Link to={lien} className="hover:underline">{nom}</Link> : nom}</h2>
      <p className="my-1 flex flex-wrap items-center gap-2 text-2xl font-bold tabular-nums">{valeur}{badge}</p>
      <div className="flex flex-wrap gap-2 text-sm text-doux">{children}</div>
    </div>
  )
}

function AlertesCritiques({ produits, total }) {
  return (
    <section className="panneau flex flex-col p-5">
      <h2 className="text-base font-semibold">Alertes critiques à traiter</h2>
      {!produits.length && <p className="mt-3 text-sm text-doux">Aucune alerte : tous les produits sont au-dessus de leur seuil.</p>}
      <ul className="divide-y divide-trait">
        {produits.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="text-sm">
              <Pastille ton={p.etat === 'rupture' ? 'rougePlein' : 'ambrePlein'}>{p.etat === 'rupture' ? 'En rupture' : 'Stock faible'}</Pastille>
              <p className="mt-1.5" title="Stock restant / seuil d'alerte">{p.nom} : {p.quantite_stock}/{p.seuil_alerte}</p>
            </div>
            <Link to="/mouvements" state={{ type: 'entree', produit_id: p.id }} className="bouton-petit">Réapprovisionner</Link>
          </li>
        ))}
      </ul>
      {total > produits.length && <Link to="/alertes" className="mt-auto pt-2 text-sm font-medium text-marque hover:underline">Voir les {total} alertes</Link>}
    </section>
  )
}

export default function TableauDeBord() {
  const [jours, setJours] = useState(30)
  const { donnees: d, erreur } = useApi('/dashboard', { jours })

  return (
    <>
      <Entete titre="Tableau de bord" sousTitre={`Aperçu de l'activité et état des stocks • ${dateLongue()}`}>
        <Link to="/mouvements" state={{ type: 'entree' }} className="bouton-entree"><SquarePlus className="size-4" aria-hidden="true" />Nouvelle entrée</Link>
        <Link to="/mouvements" state={{ type: 'sortie' }} className="bouton-sortie"><SquareMinus className="size-4" aria-hidden="true" />Nouvelle sortie</Link>
        <select className="champ !w-auto" aria-label="Période du graphique" value={jours} onChange={(e) => setJours(Number(e.target.value))}>
          <option value={7}>Période : 7 derniers jours</option>
          <option value={30}>Période : 30 derniers jours</option>
        </select>
      </Entete>

      <div className="contenu">
        <Message type="erreur">{erreur}</Message>
        {!d && !erreur && <p className="text-doux">Chargement…</p>}
        {d && (
          <div className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              <Carte icone={Wallet} teinte="bg-emerald-100 text-emerald-700" nom="Valeur du stock" valeur={dirhams(d.valeur_stock)}>
                au coût moyen • {accorder(d.produits, 'produit')}
              </Carte>
              <Carte icone={Package} teinte="bg-blue-100 text-blue-700" nom="Produits au catalogue" lien="/produits" valeur={nombre(d.produits)}
                badge={d.nouveaux_produits > 0 && <Pastille ton="vert">+{d.nouveaux_produits} cette semaine</Pastille>}>
                {accorder(d.categories, 'catégorie')}
              </Carte>
              <Carte icone={Truck} teinte="bg-amber-100 text-amber-700" nom="Fournisseurs" lien="/fournisseurs" valeur={nombre(d.fournisseurs)}>
                {d.noms_fournisseurs.join(', ')}{d.fournisseurs > d.noms_fournisseurs.length && '…'}
              </Carte>
              <Carte icone={Bell} teinte="bg-red-100 text-red-600" nom="Alertes de stock" lien="/alertes" valeur={nombre(d.alertes.total)}>
                <Pastille ton="rougePlein">{d.alertes.rupture} en rupture</Pastille>
                <Pastille ton="ambrePlein">{d.alertes.faible} en stock faible</Pastille>
              </Carte>
            </div>

            <div className="grid gap-5 xl:grid-cols-[2fr_1fr]">
              <Graphique jours={jours} donnees={d.graphique} />
              <AlertesCritiques produits={d.alertes_critiques} total={d.alertes.total} />
            </div>

            <section className="panneau overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4">
                <h2 className="text-base font-semibold">Derniers mouvements de stock</h2>
                <Link to="/mouvements" className="text-sm font-medium text-marque hover:underline">Voir l'historique</Link>
              </div>
              <ListeMouvements lignes={d.derniers_mouvements} />
            </section>
          </div>
        )}
      </div>
    </>
  )
}
