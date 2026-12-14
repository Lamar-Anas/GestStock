import { Component } from 'react'
import { signalerErreur } from '../suivi'

/** Écran affiché à la place d'une page blanche quand l'interface plante. */
export default class Secours extends Component {
  state = { plante: false }

  static getDerivedStateFromError() {
    return { plante: true }
  }

  componentDidCatch(erreur) {
    signalerErreur(erreur)
  }

  render() {
    if (!this.state.plante) return this.props.children
    return (
      <main className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <h1 className="text-2xl font-bold">Cette page a rencontré un problème</h1>
          <p className="mt-2 mb-6 text-doux">L'erreur a été signalée à l'administrateur. Vos données enregistrées ne sont pas touchées.</p>
          <a href="/" className="bouton-principal">Revenir au tableau de bord</a>
        </div>
      </main>
    )
  }
}
