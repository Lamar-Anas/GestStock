import { History, PackageCheck, Truck } from 'lucide-react'
import { useState } from 'react'
import useApi from '../api/useApi'
import ListeMouvements from '../components/ListeMouvements'
import { Vignette } from '../components/Image'
import PageFiches from '../components/PageFiches'
import { Modale, Pagination, Pastille, Segments } from '../components/ui'
import { accorder, nombre } from '../format'

function Historique({ fournisseur, onFermer }) {
  const [page, setPage] = useState(1)
  const { donnees, erreur } = useApi(`/fournisseurs/${fournisseur.id}/mouvements`, { page, per_page: 6 })
  return (
    <Modale titre={`Approvisionnements : ${fournisseur.nom}`} large onFermer={onFermer}>
      <div className="panneau overflow-hidden">
        <ListeMouvements lignes={donnees?.data} erreur={erreur} sans={['Type', 'Fournisseur', 'Motif']} vide="Aucun approvisionnement enregistré." />
        <Pagination meta={donnees?.meta} onPage={setPage} />
      </div>
      <div className="mt-6 text-right"><button type="button" className="bouton-neutre" onClick={onFermer}>Fermer</button></div>
    </Modale>
  )
}

function Indicateur({ icone: Icone, valeur, texte }) {
  return (
    <div className="panneau flex items-center gap-4 p-4">
      <span className="grid size-10 place-items-center rounded-lg bg-blue-100 text-marque-fonce"><Icone className="size-5" aria-hidden="true" /></span>
      <p className="text-sm text-doux"><strong className="block text-xl text-encre tabular-nums">{nombre(valeur)}</strong>{texte}</p>
    </div>
  )
}

export default function Fournisseurs() {
  const [historique, setHistorique] = useState(null)
  return (
    <>
      <PageFiches
        titre="Gestion des fournisseurs"
        sousTitre="Annuaire des fournisseurs et historique des approvisionnements"
        url="/fournisseurs"
        image={{}}
        recherche="Rechercher un fournisseur"
        libelles={{ ajouter: 'Ajouter un fournisseur', enregistre: 'Fournisseur enregistré.', supprime: 'Fournisseur supprimé.', vide: 'Aucun fournisseur trouvé.' }}
        blocage={(f) => f.mouvements_count > 0 && 'possède des mouvements'}
        haut={({ donnees, params, filtrer }) => donnees && (
          <>
            <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:max-w-3xl">
              <Indicateur icone={Truck} valeur={donnees.stats.total} texte="fournisseurs enregistrés" />
              <Indicateur icone={PackageCheck} valeur={donnees.stats.approvisionnements_mois} texte="approvisionnements ce mois-ci" />
            </div>
            <div className="mb-4">
              <Segments label="Ville" valeur={params.ville ?? ''} onChange={(ville) => filtrer('ville', ville)}
                options={[['', 'Tous'], ...donnees.stats.villes.map((v) => [v, v])]} />
            </div>
          </>
        )}
        colonnes={[
          ['Raison sociale', (f) => (
            <div className="flex items-center gap-3">
              <Vignette src={f.image_url} nom={f.nom} />
              <p className="min-w-40"><strong className="font-semibold">{f.nom}</strong> <span className="block text-xs text-doux">{f.adresse}</span></p>
            </div>
          )],
          ['Contact', (f) => <>{f.contact ?? '—'}<span className="block text-xs whitespace-nowrap text-doux tabular-nums">{f.telephone}</span></>],
          ['E-mail', (f) => f.email ?? '—'],
          ['Ville', (f) => f.ville ?? '—'],
          ['Mouvements', (f) => <Pastille ton={f.mouvements_count ? 'vert' : 'gris'}>{accorder(f.mouvements_count, 'entrée')}</Pastille>],
        ]}
        actions={(f) => (
          <button type="button" className="bouton-petit" onClick={() => setHistorique(f)}>
            <History className="size-3.5" aria-hidden="true" />Historique
          </button>
        )}
        champs={() => [
          { name: 'nom', label: 'Raison sociale', required: true, large: true },
          { name: 'contact', label: 'Contact' },
          { name: 'telephone', label: 'Téléphone', type: 'tel', required: true },
          { name: 'email', label: 'E-mail', type: 'email' },
          { name: 'ville', label: 'Ville' },
          { name: 'adresse', label: 'Adresse', large: true },
        ]}
      />
      {historique && <Historique fournisseur={historique} onFermer={() => setHistorique(null)} />}
    </>
  )
}
