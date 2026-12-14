import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { lireErreur } from '../api/client'
import { Champ, Message } from '../components/ui'
import { useAuth } from '../context/useAuth'

export default function Connexion() {
  const { user, pret, connecter } = useAuth()
  const [valeurs, setValeurs] = useState({ email: '', password: '' })
  const [erreur, setErreur] = useState({ message: '', champs: {} })
  const [envoi, setEnvoi] = useState(false)

  if (pret && user) return <Navigate to="/" replace />

  const changer = (e) => setValeurs({ ...valeurs, [e.target.name]: e.target.value })
  const envoyer = async (e) => {
    e.preventDefault()
    setEnvoi(true)
    try {
      await connecter(valeurs)
    } catch (err) {
      setErreur(lireErreur(err))
      setEnvoi(false)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-marque-fonce p-4">
      <form onSubmit={envoyer} noValidate className="w-full max-w-sm rounded-lg bg-white p-7">
        <h1 className="text-2xl font-bold">GesStock</h1>
        <p className="mt-1 mb-6 text-sm text-doux">Connectez-vous pour gérer le stock.</p>
        <Message type="erreur">{erreur.message}</Message>
        <div className="space-y-4">
          <Champ label="Adresse e-mail" name="email" type="email" autoComplete="username" autoFocus required
            value={valeurs.email} onChange={changer} erreur={erreur.champs.email} />
          <Champ label="Mot de passe" name="password" type="password" autoComplete="current-password" required
            value={valeurs.password} onChange={changer} erreur={erreur.champs.password} />
        </div>
        <button type="submit" className="bouton-principal mt-6 w-full" disabled={envoi}>
          {envoi ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>
    </main>
  )
}
