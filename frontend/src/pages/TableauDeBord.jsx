import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import useApi from '../api/useApi'
import ListeMouvements from '../components/ListeMouvements'
import { Entete, Message } from '../components/ui'
import { dateFr, dirhams, nombre } from '../format'

function Graphique({ jours, donnees }) {
  const total = (cle) => donnees.reduce((somme, jour) => somme + jour[cle], 0)
  const axe = { tickLine: false, tick: { fill: 'var(--color-doux)', fontSize: 12 } }
  return (
    <>
      <ul className="mb-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        {[['entrees', 'Entrées', 'bg-entree'], ['sorties', 'Sorties', 'bg-sortie']].map(([cle, texte, fond]) => (
          <li key={cle} className="flex items-center gap-2">
            <span className={`size-3 rounded-sm ${fond}`} aria-hidden="true" />{texte} : <strong className="tabular-nums">{nombre(total(cle))}</strong>
          </li>
        ))}
      </ul>
      <div className="h-64" role="img" aria-label={`Sur ${jours} jours : ${total('entrees')} unités entrées et ${total('sorties')} unités sorties`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={donnees} barGap={2} barCategoryGap="25%" margin={{ top: 4, right: 0, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke="var(--color-trait)" />
            <XAxis dataKey="date" tickFormatter={(d) => dateFr(d).slice(0, 5)} minTickGap={16} axisLine={{ stroke: 'var(--color-trait)' }} {...axe} />
            <YAxis allowDecimals={false} axisLine={false} {...axe} />
            <Tooltip labelFormatter={dateFr} cursor={{ fill: 'var(--color-fond)' }} itemStyle={{ color: 'var(--color-encre)' }}
              contentStyle={{ borderRadius: 6, borderColor: 'var(--color-trait)', fontSize: 14 }} />
            <Bar name="Entrées" dataKey="entrees" fill="var(--color-entree)" radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />
            <Bar name="Sorties" dataKey="sorties" fill="var(--color-sortie)" radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </>
  )
}

export default function TableauDeBord() {
  const [jours, setJours] = useState(7)
  const { donnees: d, erreur } = useApi('/dashboard', { jours })

  if (!d) return erreur ? <Message type="erreur">{erreur}</Message> : <p className="text-doux">Chargement…</p>

  const indicateurs = [
    ['Valeur du stock', dirhams(d.valeur_stock), "au prix d'achat"],
    ['Produits', nombre(d.produits), 'au catalogue', '/produits'],
    ['Fournisseurs', nombre(d.fournisseurs), 'enregistrés', '/fournisseurs'],
    ['Alertes', nombre(d.alertes.total), `${d.alertes.rupture} en rupture, ${d.alertes.faible} en stock faible`, '/alertes'],
  ]

  return (
    <>
      <Entete titre="Tableau de bord">
        <Link to="/mouvements" className="bouton-principal">Enregistrer un mouvement</Link>
      </Entete>
      <Message type="erreur">{erreur}</Message>

      <dl className="panneau mb-6 grid gap-px overflow-hidden bg-trait sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1.4fr]">
        {indicateurs.map(([nom, valeur, detail, lien]) => (
          <div key={nom} className="bg-white p-5">
            <dt className="text-sm text-doux">{lien ? <Link to={lien} className="hover:underline">{nom}</Link> : nom}</dt>
            <dd className={`mt-1 text-2xl font-bold tabular-nums ${nom === 'Alertes' && d.alertes.total ? 'text-rupture' : ''}`}>{valeur}</dd>
            <dd className="text-sm text-doux">{detail}</dd>
          </div>
        ))}
      </dl>

      <section className="panneau mb-6 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Entrées et sorties, en unités</h2>
          <select className="champ !w-auto" aria-label="Période" value={jours} onChange={(e) => setJours(Number(e.target.value))}>
            <option value={7}>7 derniers jours</option>
            <option value={30}>30 derniers jours</option>
          </select>
        </div>
        <Graphique jours={jours} donnees={d.graphique} />
      </section>

      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold">Derniers mouvements</h2>
        <Link to="/mouvements" className="lien">Voir l'historique</Link>
      </div>
      <ListeMouvements lignes={d.derniers_mouvements} />
    </>
  )
}
