import { useState } from 'react'
import api, { lireErreur } from '../api/client'
import { ChampImage } from './Image'
import { Champ, Message, Modale } from './ui'

// Les booléens deviennent 1 ou 0 pour correspondre aux options des listes.
const lireValeur = (v) => (typeof v === 'boolean' ? Number(v) : v)

/**
 * Formulaire de création ou de modification.
 * champs : propriétés de <Champ> plus `name` ; les erreurs 422 s'affichent sous le champ concerné.
 * boutons : reçoit l'état d'envoi et rend les boutons du bas.
 * image : ajoute le choix d'une image ({ rond } pour une photo de profil), envoyée après la fiche.
 * onEnregistre reçoit un message si la fiche est enregistrée mais pas son image.
 */
export function CorpsFormulaire({ url, element, champs, onEnregistre, boutons, image }) {
  const [fichier, setFichier] = useState(undefined)
  const [valeurs, setValeurs] = useState(() =>
    Object.fromEntries(champs.map(({ name, defaut = '' }) => [name, lireValeur(element?.[name] ?? defaut)])),
  )
  const [erreur, setErreur] = useState({ message: '', champs: {} })
  const [envoi, setEnvoi] = useState(false)

  const envoyer = async (e) => {
    e.preventDefault()
    setEnvoi(true)
    try {
      const { data } = await (element ? api.put(`${url}/${element.id}`, valeurs) : api.post(url, valeurs))
      onEnregistre(image && fichier !== undefined ? await envoyerImage(element?.id ?? data.data.id) : '')
    } catch (err) {
      setErreur(lireErreur(err))
      setEnvoi(false)
    }
  }

  const envoyerImage = async (id) => {
    try {
      if (fichier) {
        const donnees = new FormData()
        donnees.append('image', fichier)
        await api.post(`${url}/${id}/image`, donnees)
      } else {
        await api.delete(`${url}/${id}/image`)
      }
      return ''
    } catch (err) {
      const { message, champs: details } = lireErreur(err)
      return `Fiche enregistrée, mais pas l'image : ${Object.values(details)[0] ?? message}`
    }
  }

  return (
    <form onSubmit={envoyer} noValidate>
      <Message type="erreur">{erreur.message}</Message>
      <div className="grid gap-4 sm:grid-cols-2">
        {image && (
          <ChampImage className="sm:col-span-2" actuelle={element?.image_url} nom={valeurs.nom ?? valeurs.name}
            valeur={fichier} onChange={setFichier} rond={image.rond} />
        )}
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
