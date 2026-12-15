import { Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { CorpsFormulaire } from '../components/Formulaire'
import { Vignette } from '../components/Image'
import PageFiches from '../components/PageFiches'
import { Pastille } from '../components/ui'
import { accorder, jourDe } from '../format'

const CHAMPS = [
  { name: 'nom', label: 'Nom de la catégorie', required: true, large: true, placeholder: 'Ex. Quincaillerie' },
  { name: 'description', label: 'Description (facultatif)', lignes: 4, large: true },
]

export default function Categories() {
  const creation = useRef(null)
  const [creees, setCreees] = useState(0) // change la clé du formulaire pour le vider après chaque ajout

  return (
    <PageFiches
      titre="Gestion des catégories"
      sousTitre="Organisez vos produits par familles et rayons"
      url="/categories"
      image={{}}
      recherche="Rechercher une catégorie"
      libelles={{ ajouter: 'Ajouter une catégorie', enregistre: 'Catégorie enregistrée.', supprime: 'Catégorie supprimée.', vide: 'Aucune catégorie trouvée.' }}
      onAjouter={() => creation.current.querySelector('input[name=nom]').focus()}
      blocage={(c) => c.produits_count > 0 && 'contient des produits'}
      entete={({ donnees }) => (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4">
          <h2 className="text-base font-semibold">Toutes les catégories</h2>
          {donnees && <Pastille>{accorder(donnees.meta.total, 'catégorie')}</Pastille>}
        </div>
      )}
      colonnes={[
        ['Nom', (c) => (
          <div className="flex items-center gap-3">
            <Vignette src={c.image_url} nom={c.nom} taille="size-11" />
            <p><strong className="font-semibold">{c.nom}</strong> <span className="block text-doux">{c.description}</span></p>
          </div>
        )],
        ['Produits associés', (c) => <Pastille>{accorder(c.produits_count, 'produit')}</Pastille>],
        ['Date de création', (c) => jourDe(c.created_at), 'tabular-nums'],
      ]}
      champs={() => CHAMPS}
      lateral={({ termine }) => (
        <section ref={creation} className="panneau self-start p-5">
          <h2 className="mb-4 text-base font-semibold">Créer une catégorie</h2>
          <CorpsFormulaire key={creees} url="/categories" champs={CHAMPS} image={{}}
            onEnregistre={(probleme) => { setCreees(creees + 1); termine('Catégorie ajoutée.', probleme) }}
            boutons={(envoi) => (
              <button type="submit" className="bouton-degrade mt-5 w-full" disabled={envoi}>
                <Plus className="size-4" aria-hidden="true" />Ajouter la catégorie
              </button>
            )} />
        </section>
      )}
    />
  )
}
