import { useState } from 'react'
import api, { lireErreur } from '../api/client'
import { Message, Modale } from './ui'

export default function Suppression({ url, nom, onFermer, onSupprime }) {
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)

  const supprimer = async () => {
    setEnvoi(true)
    try {
      await api.delete(url)
      onSupprime()
    } catch (e) {
      setErreur(lireErreur(e).message)
      setEnvoi(false)
    }
  }

  return (
    <Modale titre={`Supprimer « ${nom} » ?`} onFermer={onFermer}>
      <Message type="erreur">{erreur}</Message>
      {!erreur && <p className="text-sm">Cette suppression est définitive.</p>}
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className="bouton-neutre" onClick={onFermer}>{erreur ? 'Fermer' : 'Annuler'}</button>
        {!erreur && <button type="button" className="bouton-danger" disabled={envoi} onClick={supprimer}>Supprimer</button>}
      </div>
    </Modale>
  )
}
