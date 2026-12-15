import { ArrowRight, Bot, Send, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { lireErreur } from '../api/client'
import { useAuth } from '../context/useAuth'

const SUGGESTIONS = {
  admin: ['Produits en rupture', 'Que faut-il commander ?', 'Quelle est la marge de ce mois ?', 'Commandes en cours'],
  magasinier: ['Produits en rupture', 'Que faut-il commander ?', "Mouvements d'aujourd'hui", 'Comment faire un inventaire ?'],
  comptable: ['Quelle est la marge de ce mois ?', "Chiffre d'affaires de l'année", 'Valeur du stock', 'Produits dormants'],
}

/** Assistant de GesStock : il répond seulement aux questions sur le projet, à partir des vraies données. */
export default function Assistant() {
  const { user } = useAuth()
  const [ouvert, setOuvert] = useState(false)
  const [messages, setMessages] = useState([])
  const [question, setQuestion] = useState('')
  const [attente, setAttente] = useState(false)
  const [suggestions, setSuggestions] = useState(SUGGESTIONS[user.role] ?? SUGGESTIONS.admin)
  const fil = useRef(null)
  const champ = useRef(null)
  const bouton = useRef(null)

  useEffect(() => {
    fil.current?.scrollTo({ top: fil.current.scrollHeight, behavior: 'smooth' })
  }, [messages, attente])

  useEffect(() => {
    if (!ouvert) return undefined
    champ.current?.focus()
    const echap = (e) => {
      if (e.key === 'Escape') fermer()
    }
    document.addEventListener('keydown', echap)
    return () => document.removeEventListener('keydown', echap)
  }, [ouvert])

  function fermer() {
    setOuvert(false)
    bouton.current?.focus()
  }

  async function demander(texte) {
    const q = texte.trim()
    if (!q || attente) return
    setQuestion('')
    setMessages((m) => [...m, { de: 'moi', texte: q }])
    setAttente(true)
    try {
      const { data } = await api.post('/assistant', { question: q })
      setMessages((m) => [...m, { de: 'assistant', ...data }])
      if (data.suggestions?.length) setSuggestions(data.suggestions)
    } catch (erreur) {
      setMessages((m) => [...m, { de: 'assistant', type: 'erreur', reponse: lireErreur(erreur).message }])
    } finally {
      setAttente(false)
      champ.current?.focus()
    }
  }

  return (
    <>
      {ouvert && (
        <section role="dialog" aria-label="Assistant GesStock"
          className="fixed right-4 bottom-20 z-40 flex h-[min(34rem,calc(100vh-7rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-trait bg-surface text-encre shadow-2xl print:hidden">
          <header className="flex items-center gap-3 bg-nuit px-4 py-3 text-white">
            <span className="grid size-9 place-items-center rounded-full bg-marque"><Bot className="size-5" aria-hidden="true" /></span>
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold">Assistant GesStock</h2>
              <p className="text-xs text-white/70">Questions sur le stock, les produits, la comptabilité…</p>
            </div>
            <button type="button" onClick={fermer} aria-label="Fermer l'assistant"
              className="grid size-9 place-items-center rounded-lg hover:bg-white/10 focus-visible:outline-white">
              <X className="size-5" aria-hidden="true" />
            </button>
          </header>

          <div ref={fil} className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {messages.length === 0 && (
              <p className="rounded-xl bg-fond p-3 text-sm text-doux">
                Bonjour {user.name.split(' ')[0]} ! Je réponds uniquement aux questions sur GesStock, à partir des données de l'application. Choisissez une question ci-dessous ou écrivez la vôtre.
              </p>
            )}
            {messages.map((m, i) => m.de === 'moi'
              ? <p key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-marque px-3 py-2 text-sm text-white">{m.texte}</p>
              : <Reponse key={i} message={m} onLien={fermer} />)}
            {attente && <p className="w-fit rounded-2xl bg-fond px-3 py-2 text-sm text-doux">L'assistant cherche…</p>}
          </div>

          <div className="border-t border-trait p-3">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {suggestions.map((s) => (
                <button key={s} type="button" onClick={() => demander(s)} disabled={attente}
                  className="rounded-full border border-trait px-2.5 py-1 text-xs text-doux hover:border-marque hover:text-marque disabled:opacity-50">
                  {s}
                </button>
              ))}
            </div>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); demander(question) }}>
              <label htmlFor="question-assistant" className="sr-only">Votre question</label>
              <input id="question-assistant" ref={champ} value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={300}
                placeholder="Ex. : combien reste-t-il de pinceaux ?" autoComplete="off"
                className="min-w-0 flex-1 rounded-lg border border-trait bg-surface px-3 py-2 text-sm" />
              <button type="submit" disabled={attente || !question.trim()} aria-label="Envoyer la question"
                className="grid size-10 place-items-center rounded-lg bg-marque text-white hover:bg-marque-fonce disabled:opacity-50">
                <Send className="size-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </section>
      )}

      <button ref={bouton} type="button" onClick={() => (ouvert ? fermer() : setOuvert(true))} aria-expanded={ouvert}
        className="fixed right-4 bottom-4 z-40 flex items-center gap-2 rounded-full bg-marque px-4 py-3 font-medium text-white shadow-lg hover:bg-marque-fonce print:hidden">
        {ouvert ? <X className="size-5" aria-hidden="true" /> : <Bot className="size-5" aria-hidden="true" />}
        Assistant
      </button>
    </>
  )
}

function Reponse({ message, onLien }) {
  const ton = { hors_sujet: 'border-faible/40 bg-faible/10', refus: 'border-faible/40 bg-faible/10', erreur: 'border-rupture/40 bg-rupture/10' }[message.type]
  return (
    <div className={`max-w-[92%] rounded-2xl rounded-bl-sm border px-3 py-2 text-sm ${ton ?? 'border-trait bg-fond'}`}>
      <p>{message.reponse}</p>
      {message.liste?.length > 0 && (
        <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
          {message.liste.map((l) => <li key={l}>{l}</li>)}
        </ul>
      )}
      {message.liens?.map((l) => (
        <Link key={l.url} to={l.url} onClick={onLien} className="mt-2 inline-flex items-center gap-1 font-medium text-marque hover:underline">
          {l.texte}<ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      ))}
    </div>
  )
}
