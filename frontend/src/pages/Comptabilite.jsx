import { ArrowDownRight, ArrowUpRight, Banknote, ClipboardList, Gauge, Printer, ShoppingCart, TrendingUp, TriangleAlert, Wallet } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { lireErreur } from '../api/client'
import useApi from '../api/useApi'
import BoutonExport from '../components/BoutonExport'
import Impression, { TableauImprime } from '../components/Impression'
import { Champ, Entete, Message, Pastille, Segments, Tableau } from '../components/ui'
import { avecUnite, aujourdhui, dateFr, dirhams, moisFr, nombre, pourcent } from '../format'
import { Carte } from './TableauDeBord'

const debutDe = (periode) => {
  const d = new Date()
  d.setDate(1) // avant de changer de mois : le 31 n'existe pas partout
  if (periode === 'trimestre') d.setMonth(d.getMonth() - 2)
  if (periode === 'annee') { d.setMonth(0); d.setDate(1) }
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
}

const PERIODES = [['mois', 'Ce mois'], ['trimestre', '3 derniers mois'], ['annee', 'Cette année'], ['libre', 'Dates libres']]
const CLASSES = { A: 'rouge', B: 'ambre', C: 'gris' }

/** Montant signé, vert s'il est positif. */
const Signe = ({ valeur }) => (
  <span className={valeur > 0 ? 'text-entree' : valeur < 0 ? 'text-sortie' : ''}>{valeur > 0 ? '+' : ''}{dirhams(valeur)}</span>
)

function Graphique({ mois }) {
  const axe = { tickLine: false, tick: { fill: 'var(--color-doux)', fontSize: 12 } }
  return (
    <section className="panneau min-w-0 p-5">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold">Achats et chiffre d'affaires par mois</h2>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-doux">
          <li className="flex items-center gap-2"><span className="size-3 rounded-sm bg-graphe-entrees" aria-hidden="true" />Achats</li>
          <li className="flex items-center gap-2"><span className="size-3 rounded-sm bg-graphe-sorties" aria-hidden="true" />Chiffre d'affaires</li>
        </ul>
      </div>
      <div className="h-64" role="img" aria-label="Achats et chiffre d'affaires par mois, détaillés dans le tableau ci-dessous">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={mois} barGap={2} barCategoryGap="30%" margin={{ top: 4, right: 0, bottom: 0, left: 8 }}>
            <CartesianGrid vertical={false} stroke="var(--color-trait)" />
            <XAxis dataKey="mois" tickFormatter={(m) => moisFr(m).slice(0, 4) + '.'} axisLine={{ stroke: 'var(--color-trait)' }} {...axe} />
            <YAxis axisLine={false} tickFormatter={(n) => nombre(n)} {...axe} />
            <Tooltip labelFormatter={moisFr} formatter={(v) => dirhams(v)} cursor={{ fill: 'var(--color-fond)' }} itemStyle={{ color: 'var(--color-encre)' }}
              contentStyle={{ backgroundColor: 'var(--color-surface)', borderRadius: 8, borderColor: 'var(--color-trait)', fontSize: 14 }} />
            <Bar name="Achats" dataKey="achats" fill="var(--color-graphe-entrees)" radius={[4, 4, 0, 0]} maxBarSize={40} isAnimationActive={false} />
            <Bar name="Chiffre d'affaires" dataKey="chiffre_affaires" fill="var(--color-graphe-sorties)" radius={[4, 4, 0, 0]} maxBarSize={40} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-4 overflow-x-auto">
        <Tableau lignes={mois.map((m) => ({ ...m, id: m.mois }))} colonnes={[
          ['Mois', (m) => <span className="first-letter:uppercase">{moisFr(m.mois)}</span>],
          ['Achats', (m) => dirhams(m.achats), 'nombre'],
          ["Chiffre d'affaires", (m) => dirhams(m.chiffre_affaires), 'nombre'],
          ['Marge brute', (m) => <Signe valeur={m.marge} />, 'nombre'],
        ]} />
      </div>
    </section>
  )
}

/** État de valorisation imprimable : un produit par ligne, à la fin de la période. */
function Valorisation({ rapport: r, onFini }) {
  const lignes = r.produits.filter((p) => p.quantite !== 0).map((p) => ({ ...p, id: p.produit_id }))
  return (
    <Impression titre={`État de valorisation au ${dateFr(r.periode.fin)}`} onFini={onFini}>
      <TableauImprime lignes={lignes} colonnes={[
        ['Référence', (p) => p.sku],
        ['Produit', (p) => p.nom],
        ['Quantité', (p) => avecUnite(p.quantite, p.unite), true],
        ['Coût moyen', (p) => dirhams(p.cout_moyen), true],
        ['Valeur', (p) => dirhams(p.valeur), true],
      ]} />
      <p className="mt-4 text-right font-bold">Valeur totale du stock : {dirhams(r.indicateurs.valeur_fin)}</p>
      <p className="mt-2 text-xs">Méthode : coût moyen unitaire pondéré. Période du {dateFr(r.periode.debut)} au {dateFr(r.periode.fin)}.</p>
    </Impression>
  )
}

export default function Comptabilite() {
  const [periode, setPeriode] = useState('annee')
  const [dates, setDates] = useState({ date_debut: debutDe('mois'), date_fin: aujourdhui() })
  const [filtre, setFiltre] = useState('')
  const [panne, setPanne] = useState('')
  const [impression, setImpression] = useState(false)
  const params = periode === 'libre' ? dates : { date_debut: debutDe(periode), date_fin: aujourdhui() }
  const { donnees: r, erreur } = useApi('/comptabilite', params)
  const fini = useCallback(() => setImpression(false), [])

  const i = r?.indicateurs
  const produits = r?.produits.filter((p) => !filtre || (filtre === 'dormant' ? p.dormant : p.classe === filtre)) ?? []

  return (
    <>
      <Entete titre="Comptabilité" sousTitre={r ? `Valorisation, achats, ventes et marges • du ${dateFr(r.periode.debut)} au ${dateFr(r.periode.fin)}` : 'Valorisation, achats, ventes et marges'}>
        <Segments label="Période" valeur={periode} options={PERIODES} onChange={setPeriode} />
        <button type="button" className="bouton-neutre" disabled={!r} onClick={() => setImpression(true)}>
          <Printer className="size-4" aria-hidden="true" />Imprimer la valorisation
        </button>
        <BoutonExport url="/comptabilite/export" nom="comptabilite" filtres={params} onErreur={(e) => setPanne(lireErreur(e).message)} />
      </Entete>

      <div className="contenu space-y-5">
        {periode === 'libre' && (
          <div className="panneau flex flex-wrap gap-4 p-4">
            <Champ label="Du" type="date" max={dates.date_fin} value={dates.date_debut} onChange={(e) => setDates({ ...dates, date_debut: e.target.value })} />
            <Champ label="Au" type="date" max={aujourdhui()} value={dates.date_fin} onChange={(e) => setDates({ ...dates, date_fin: e.target.value })} />
          </div>
        )}
        <Message type="erreur">{erreur ?? panne}</Message>
        {!r && !erreur && <p className="text-doux">Chargement…</p>}
        {r && (
          <>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              <Carte icone={Wallet} teinte="bg-emerald-100 text-emerald-700" nom="Valeur du stock" valeur={dirhams(i.valeur_fin)}>
                <span className="flex items-center gap-1">
                  {i.valeur_fin >= i.valeur_debut ? <ArrowUpRight className="size-4" aria-hidden="true" /> : <ArrowDownRight className="size-4" aria-hidden="true" />}
                  <Signe valeur={Math.round((i.valeur_fin - i.valeur_debut) * 100) / 100} /> sur la période
                </span>
              </Carte>
              <Carte icone={Banknote} teinte="bg-blue-100 text-blue-700" nom="Chiffre d'affaires" valeur={dirhams(i.chiffre_affaires)}>
                ventes au prix réel de chaque sortie
              </Carte>
              <Carte icone={TrendingUp} teinte="bg-purple-100 text-purple-800" nom="Marge brute" valeur={dirhams(i.marge)}
                badge={i.taux_marge !== null && <Pastille ton="vert">{pourcent(i.taux_marge)}</Pastille>}>
                coût des ventes : {dirhams(i.cout_ventes)}
              </Carte>
              <Carte icone={ShoppingCart} teinte="bg-amber-100 text-amber-700" nom="Achats" valeur={dirhams(i.achats)}>
                livraisons fournisseurs reçues
              </Carte>
              <Carte icone={TriangleAlert} teinte="bg-red-100 text-red-600" nom="Pertes et casse" valeur={dirhams(i.pertes)}>
                usage interne : {dirhams(i.usage_interne)}
              </Carte>
              <Carte icone={ClipboardList} teinte="bg-slate-100 text-slate-800" nom="Écarts d'inventaire" valeur={<Signe valeur={i.ecarts_inventaire} />}>
                corrections au coût moyen
              </Carte>
              <Carte icone={Gauge} teinte="bg-blue-100 text-blue-700" nom="Rotation du stock"
                valeur={i.rotation === null ? '—' : `${nombre(i.rotation)} fois`}>
                {i.couverture_jours === null ? 'aucune sortie sur la période' : `stock pour environ ${nombre(i.couverture_jours)} jours`}
              </Carte>
              <Carte icone={ClipboardList} teinte="bg-amber-100 text-amber-700" nom="Commandes en cours" lien="/commandes" valeur={dirhams(i.commandes_en_cours)}>
                montant déjà engagé
              </Carte>
            </div>

            <Graphique mois={r.par_mois} />

            <div className="grid gap-5 xl:grid-cols-2">
              <section className="panneau overflow-hidden">
                <h2 className="p-4 text-base font-semibold">Par catégorie</h2>
                <Tableau lignes={r.par_categorie.map((c) => ({ ...c, id: c.nom }))} vide="Aucune catégorie." colonnes={[
                  ['Catégorie', (c) => c.nom],
                  ['Valeur du stock', (c) => dirhams(c.valeur_stock), 'nombre'],
                  ["Chiffre d'affaires", (c) => dirhams(c.chiffre_affaires), 'nombre'],
                  ['Marge', (c) => <Signe valeur={c.marge} />, 'nombre'],
                ]} />
              </section>
              <section className="panneau overflow-hidden">
                <h2 className="p-4 text-base font-semibold">Achats par fournisseur</h2>
                <Tableau lignes={r.par_fournisseur.map((f) => ({ ...f, id: f.nom }))} vide="Aucune livraison sur la période." colonnes={[
                  ['Fournisseur', (f) => f.nom],
                  ['Livraisons', (f) => f.livraisons, 'nombre'],
                  ['Achats', (f) => dirhams(f.achats), 'nombre'],
                ]} />
              </section>
            </div>

            <section className="panneau overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <h2 className="text-base font-semibold">Analyse par produit</h2>
                  <p className="text-sm text-doux">Classe A : 80 % de la valeur consommée • B : 15 % • C : le reste. Dormant : en stock, sans sortie depuis 90 jours.</p>
                </div>
                <Segments label="Filtre des produits" valeur={filtre} onChange={setFiltre}
                  options={[['', 'Tous'], ['A', 'Classe A'], ['B', 'Classe B'], ['C', 'Classe C'], ['dormant', `Dormants (${r.produits.filter((p) => p.dormant).length})`]]} />
              </div>
              <Tableau lignes={produits.map((p) => ({ ...p, id: p.produit_id }))} vide="Aucun produit dans ce filtre." colonnes={[
                ['Produit', (p) => <><strong className="font-semibold">{p.nom}</strong> <span className="block text-xs text-doux">{p.sku}</span></>],
                ['Classe', (p) => <Pastille ton={CLASSES[p.classe]}>{p.classe}</Pastille>],
                ['Stock fin', (p) => avecUnite(p.quantite, p.unite), 'nombre whitespace-nowrap'],
                ['Valeur', (p) => dirhams(p.valeur), 'nombre'],
                ['Vendu', (p) => nombre(p.quantite_vendue), 'nombre'],
                ["Chiffre d'affaires", (p) => dirhams(p.chiffre_affaires), 'nombre'],
                ['Marge', (p) => <>{dirhams(p.marge)}{p.taux_marge !== null && <span className="block text-xs text-doux">{pourcent(p.taux_marge)}</span>}</>, 'nombre'],
                ['Dernière sortie', (p) => (
                  <>{p.derniere_sortie ? dateFr(p.derniere_sortie) : 'Jamais'}{p.dormant && <span className="ml-2"><Pastille ton="ambre">Dormant</Pastille></span>}</>
                ), 'whitespace-nowrap'],
              ]} />
            </section>

            <details className="panneau p-4 text-sm text-doux">
              <summary className="cursor-pointer font-medium text-encre">Comment ces chiffres sont calculés</summary>
              <ul className="mt-3 list-disc space-y-1 pl-5">
                <li>Valeur du stock : quantité × coût moyen pondéré, recalculé à chaque livraison.</li>
                <li>Chiffre d'affaires : quantité vendue × prix de vente saisi sur chaque sortie « vente ».</li>
                <li>Coût des ventes et pertes : quantité × coût moyen du produit au moment de la sortie.</li>
                <li>Rotation : valeur consommée (ventes, usage interne, pertes) ÷ stock moyen entre le début et la fin de la période.</li>
                <li>Les ventes enregistrées avant l'ajout du prix de vente utilisent le prix de la fiche produit.</li>
              </ul>
            </details>
          </>
        )}
      </div>
      {impression && r && <Valorisation rapport={r} onFini={fini} />}
    </>
  )
}
