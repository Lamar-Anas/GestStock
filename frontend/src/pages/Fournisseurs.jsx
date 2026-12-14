import { useState } from 'react'
import useApi from '../api/useApi'
import ListeMouvements from '../components/ListeMouvements'
import PageFiches from '../components/PageFiches'
import { Modale, Pagination } from '../components/ui'

function Historique({ fournisseur, onFermer }) {
  const [page, setPage] = useState(1)
  const { donnees, erreur } = useApi(`/fournisseurs/${fournisseur.id}/mouvements`, { page, per_page: 6 })
  return (
    <Modale titre={`Approvisionnements : ${fournisseur.nom}`} onFermer={onFermer}>
      <ListeMouvements lignes={donnees?.data} erreur={erreur} sans={['Type', 'Fournisseur', 'Motif']} vide="Aucun approvisionnement enregistré." />
      <Pagination meta={donnees?.meta} onPage={setPage} />
      <div className="mt-6 text-right"><button type="button" className="bouton-neutre" onClick={onFermer}>Fermer</button></div>
    </Modale>
  )
}

export default function Fournisseurs() {
  const [historique, setHistorique] = useState(null)
  return (
    <>
      <PageFiches
        titre="Fournisseurs"
        url="/fournisseurs"
        recherche="Rechercher par nom, contact ou ville"
        libelles={{ ajouter: 'Ajouter un fournisseur', enregistre: 'Fournisseur enregistré.', supprime: 'Fournisseur supprimé.', vide: 'Aucun fournisseur trouvé.' }}
        colonnes={[
          ['Raison sociale', (f) => <><strong>{f.nom}</strong> <span className="block text-xs text-doux">{f.contact}</span></>],
          ['Téléphone', (f) => f.telephone, 'whitespace-nowrap tabular-nums'],
          ['E-mail', (f) => f.email ?? '—'],
          ['Ville', (f) => f.ville ?? '—'],
        ]}
        actions={(f) => <button type="button" className="lien" onClick={() => setHistorique(f)}>Historique</button>}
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
