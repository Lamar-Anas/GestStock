import PageFiches from '../components/PageFiches'

export default function Categories() {
  return (
    <PageFiches
      titre="Catégories"
      url="/categories"
      recherche="Rechercher une catégorie"
      libelles={{ ajouter: 'Ajouter une catégorie', enregistre: 'Catégorie enregistrée.', supprime: 'Catégorie supprimée.', vide: 'Aucune catégorie trouvée.' }}
      colonnes={[
        ['Nom', (c) => <strong>{c.nom}</strong>],
        ['Description', (c) => c.description ?? '—'],
        ['Produits', (c) => c.produits_count, 'nombre'],
      ]}
      champs={() => [
        { name: 'nom', label: 'Nom', required: true, large: true },
        { name: 'description', label: 'Description', large: true },
      ]}
    />
  )
}
