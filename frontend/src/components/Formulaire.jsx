import { useState } from 'react'
import api, { lireErreur } from '../api/client'
import { Champ, Message, Modale } from './ui'

// Les booléens deviennent 1 ou 0 pour correspondre aux options des listes.
const lireValeur = (v) => (typeof v === 'boolean' ? Number(v) : v)

/**
 * Formulaire de création ou de modification.
 * champs : propriétés de <Champ> plus `name` ; les erreurs 422 s'affichent sous le champ concerné.
 * boutons : reçoit l'état d'envoi et rend les boutons du bas.
 */
export function CorpsFormulaire({ url, element, champs, onEnregistre, boutons }) {
  const [valeurs, setValeurs] = useState(() =>
    Object.fromEntries(champs.map(({ name, defaut = '' }) => [name, lireValeur(element?.[name] ?? defaut)])),
  )
  const [erreur, setErreur] = useState({ message: '', champs: {} })
  const [envoi, setEnvoi] = useState(false)

  const envoyer = async (e) => {
    e.preventDefault()
    setEnvoi(true)
    try {
      await (element ? api.put(`${url}/${element.id}`, valeurs) : api.post(url, valeurs))
      onEnregistre()
    } catch (err) {
      setErreur(lireErreur(err))
      setEnvoi(false)
    }
  }

  return (
    <form onSubmit={envoyer} noValidate>
      <Message type="erreur">{erreur.message}</Message>
      <div className="grid gap-4 sm:grid-cols-2">
        {champs.map(({ name, defaut, large, ...props }) => (
          <Champ key={name} name={name} {...props} className={large ? 'sm:col-span-2' : ''}
            value={valeurs[name]} erreur={erreur.champs[name]}
            onChange={(e) => setValeurs({ ...valeurs, [name]: e.target.value })} />
        ))}
      </div>
      {boutons(envoi)}
    </form>
  )
}

export default function Formulaire({ titre, onFermer, ...props }) {
  return (
    <Modale titre={titre} onFermer={onFermer}>
      <CorpsFormulaire {...props} boutons={(envoi) => (
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="bouton-neutre" onClick={onFermer}>Annuler</button>
          <button type="submit" className="bouton-principal" disabled={envoi}>{envoi ? 'Enregistrement…' : 'Enregistrer'}</button>
        </div>
      )} />
    </Modale>
  )
}
