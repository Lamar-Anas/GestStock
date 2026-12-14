import { useCallback, useEffect, useState } from 'react'
import api, { lireErreur, sansVides } from './client'

/** Charge une ressource et la recharge quand l'URL ou les paramètres changent. Sans URL, ne fait rien. */
export default function useApi(url, params = {}) {
  const [etat, setEtat] = useState({ donnees: null, erreur: null })
  const [version, setVersion] = useState(0)
  const cle = JSON.stringify(params)

  useEffect(() => {
    if (!url) return undefined
    const controleur = new AbortController()
    api.get(url, { params: sansVides(JSON.parse(cle)), signal: controleur.signal })
      .then(({ data }) => setEtat({ donnees: data, erreur: null }))
      .catch((e) => {
        if (!controleur.signal.aborted) setEtat((avant) => ({ ...avant, erreur: lireErreur(e).message }))
      })

    return () => controleur.abort()
  }, [url, cle, version])

  const recharger = useCallback(() => setVersion((v) => v + 1), [])
  return { ...etat, recharger }
}
