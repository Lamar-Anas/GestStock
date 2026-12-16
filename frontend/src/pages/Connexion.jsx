import { ArrowLeft, ArrowRight, Eye, EyeOff, Mail, PackageOpen } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import api, { lireErreur } from '../api/client'
import { Champ, Message } from '../components/ui'
import { useAuth } from '../context/useAuth'

/** Carton vu de face, posé sur la ligne y. */
const Carton = ({ x, y, l, h }) => <path d={`M${x} ${y}v${-h}h${l}v${h}zM${x + l / 2 - 4} ${y - h}v9l4-3 4 3v-9M${x + 5} ${y - 6}h9`} />

/** Plan d'entrepôt en fond : quadrillage, cotes et rayonnages. */
function Plan() {
  return (
    <svg viewBox="0 0 480 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true"
      className="absolute inset-0 size-full fill-none stroke-blue-300/35">
      <g strokeWidth=".6">
        <path d="M210 52h270M210 88h270M220 120h260M230 156h250M250 196h230M284 0v218M326 0v244M367 0v262M403 0v268M442 0v268M272 212 480 4" />
        <path d="M40 440v120M78 440v120M146 466v180M172 466v120M242 524v196M0 720 204 510M120 536h138M120 580h150M120 650h150" />
      </g>
      <g strokeWidth="1.1">
        <path d="M268 0v46h52V0M338 56v32m-3-28 3-4 3 4m-6 24 3 4 3-4M425 52l54 54m-7-1 7 1-1-7" />
        <path strokeDasharray="4 3" d="M274 0v40h40V0M385 0l-37 38m0-7v7h7M385 0l95 92M274 56h40M398 90l24 24 28-28M454 188v52h26" />
        <path d="M480 132h-56v50h56M424 142h56M430 137h1m4 0h1m4 0h1M304 168l26-26 8 8-26 26q-8 4-8-8zM334 146l18-18 5-3 1 2-3 5-17 18M392 162h16v6h-16zM396 168v30l4 4 4-4v-30m-8 6 8 4m-8 4 8 4m-8 4 8 4" />
      </g>
      <g strokeWidth="1.2">
        <path d="M0 515h112v5H0M0 556h112v5H0M0 597h112v5H0M0 638h112v5H0M112 504h6v146h-6z" />
        <Carton x={10} y={515} l={38} h={34} /><Carton x={54} y={515} l={20} h={18} />
        <Carton x={8} y={556} l={18} h={24} /><Carton x={30} y={556} l={18} h={18} /><Carton x={54} y={556} l={18} h={18} /><Carton x={78} y={556} l={28} h={26} />
        <Carton x={14} y={597} l={24} h={22} /><Carton x={43} y={597} l={30} h={28} /><Carton x={79} y={597} l={25} h={22} />
        <Carton x={10} y={638} l={48} h={24} /><Carton x={65} y={638} l={38} h={26} />
        <path d="M126 650h100v20H126zM126 656h100M126 664h100M140 656v8m30-8v8m10-8v8m30-8v8" />
        <Carton x={132} y={650} l={40} h={30} /><Carton x={172} y={650} l={46} h={44} /><Carton x={136} y={620} l={50} h={48} />
        <path d="M181 572v-28h44v62M187 571v-21h32v50" />
      </g>
      <path strokeDasharray="4 3" strokeWidth="1" d="m0 622 58 58m0-7v7h-7M80 718l30-30m-7 0h7v7" />
    </svg>
  )
}

/** Fond d'entrepôt à gauche, carte à droite : commun à la connexion et au nouveau mot de passe. */
function Cadre({ onSubmit, sousTitre, children }) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[3fr_5fr]">
      <div className="relative hidden overflow-hidden bg-linear-to-br from-nuit via-[#172554] to-[#1e3a8a] lg:grid lg:place-items-center">
        <Plan />
        <div className="relative pb-24 text-center text-white">
          <PackageOpen className="mx-auto mb-5 size-16 text-blue-400" strokeWidth={1.5} aria-hidden="true" />
          <p className="text-5xl font-bold tracking-tight">GesStock</p>
          <p className="mt-3 text-white/75">Gestion de Stock &amp; Produits</p>
        </div>
      </div>

      <div className="grid place-items-center p-4">
        <form onSubmit={onSubmit} noValidate className="w-full max-w-[30rem] rounded-2xl border border-trait bg-surface p-6 shadow-xl shadow-black/10 sm:p-9">
          <div className="mb-6 border-b border-trait pb-6 text-center">
            <h1 className="text-3xl font-bold tracking-tight">GesStock</h1>
            <p className="mt-1 text-doux">{sousTitre}</p>
          </div>
          {children}
        </form>
      </div>
    </main>
  )
}

function ChampMotDePasse({ visible, onBasculer, ...props }) {
  const Oeil = visible ? EyeOff : Eye
  return (
    <Champ type={visible ? 'text' : 'password'} required {...props}
      suffixe={(
        <button type="button" className="grid w-10 place-items-center rounded-lg text-slate-500 hover:text-encre" onClick={onBasculer}
          aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}><Oeil className="size-4" aria-hidden="true" /></button>
      )} />
  )
}

const bandeau = (texte) => (
  <p className="mb-5 rounded-lg border border-l-4 border-trait border-l-connexion bg-slate-50 px-4 py-3 text-sm font-medium">{texte}</p>
)

/** Demande du lien : la réponse est la même que l'adresse existe ou non. */
function Oubli({ email, onRetour, motif = '' }) {
  const [valeur, setValeur] = useState(email)
  const [erreur, setErreur] = useState({ message: '', champs: {} })
  const [envoye, setEnvoye] = useState('')
  const [envoi, setEnvoi] = useState(false)

  const envoyer = async (e) => {
    e.preventDefault()
    setEnvoi(true)
    try {
      const { data } = await api.post('/mot-de-passe/oubli', { email: valeur })
      setErreur({ message: '', champs: {} })
      setEnvoye(data.message)
    } catch (err) {
      setErreur(lireErreur(err))
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <Cadre onSubmit={envoyer} sousTitre="Mot de passe oublié">
      {erreur.message ? <Message type="erreur">{erreur.message}</Message>
        : envoye ? <Message>{envoye}</Message>
          : motif ? <Message type="erreur">{motif}</Message>
            : bandeau('Saisissez votre adresse : vous recevrez un lien pour choisir un nouveau mot de passe.')}
      <Champ label="Adresse e-mail" name="email" type="email" autoComplete="username" autoFocus required icone={Mail}
        placeholder="exemple@gesstock.ma" value={valeur} onChange={(e) => setValeur(e.target.value)} erreur={erreur.champs.email} />
      <button type="submit" className="bouton-principal mt-5 min-h-11 w-full !bg-connexion hover:!brightness-90" disabled={envoi}>
        {envoi ? 'Envoi…' : envoye ? 'Renvoyer le lien' : 'Recevoir le lien'}
      </button>
      <button type="button" className="mt-3 flex min-h-10 w-full items-center justify-center gap-2 text-sm text-connexion hover:underline" onClick={onRetour}>
        <ArrowLeft className="size-4" aria-hidden="true" />Retour à la connexion
      </button>
    </Cadre>
  )
}

/** Page ouverte depuis le lien de l'e-mail : /reinitialisation?token=…&email=… */
export function Reinitialisation() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const token = params.get('token')
  const email = params.get('email')
  const [valeurs, setValeurs] = useState({ password: '', password_confirmation: '' })
  const [visible, setVisible] = useState(false)
  const [erreur, setErreur] = useState({ message: '', champs: {} })
  const [envoi, setEnvoi] = useState(false)
  // Lien incomplet, expiré ou déjà utilisé : on redemande l'adresse, comme la première fois.
  const [motif, setMotif] = useState(token && email ? '' : "Ce lien est incomplet. Saisissez l'adresse du compte pour recevoir un nouveau lien.")

  const changer = (e) => setValeurs({ ...valeurs, [e.target.name]: e.target.value })
  const envoyer = async (e) => {
    e.preventDefault()
    setEnvoi(true)
    try {
      await api.post('/mot-de-passe/reinitialisation', { token, email, ...valeurs })
      // La connexion s'ouvre avec la bonne adresse déjà remplie.
      navigate('/connexion', { replace: true, state: { email, change: true } })
    } catch (err) {
      const lu = lireErreur(err)
      if (lu.champs.token) setMotif("Ce lien n'est plus valable : il a expiré (60 minutes) ou a déjà servi. Saisissez l'adresse du compte pour recevoir un nouveau lien.")
      else setErreur(lu)
      setEnvoi(false)
    }
  }

  if (motif) return <Oubli email={email ?? ''} motif={motif} onRetour={() => navigate('/connexion')} />

  return (
    <Cadre onSubmit={envoyer} sousTitre="Nouveau mot de passe">
      {erreur.message ? <Message type="erreur">{erreur.message}</Message> : bandeau(`Compte : ${email}`)}
      <div className="space-y-4">
        <ChampMotDePasse label="Nouveau mot de passe" name="password" autoComplete="new-password" autoFocus minLength={8}
          placeholder="8 caractères au moins" value={valeurs.password} onChange={changer} erreur={erreur.champs.password}
          visible={visible} onBasculer={() => setVisible(!visible)} />
        <ChampMotDePasse label="Confirmer le mot de passe" name="password_confirmation" autoComplete="new-password"
          value={valeurs.password_confirmation} onChange={changer} visible={visible} onBasculer={() => setVisible(!visible)} />
      </div>
      <button type="submit" className="bouton-principal mt-5 min-h-11 w-full !bg-connexion hover:!brightness-90" disabled={envoi}>
        {envoi ? 'Enregistrement…' : 'Enregistrer le mot de passe'}
      </button>
    </Cadre>
  )
}

export default function Connexion() {
  const { user, pret, connecter } = useAuth()
  const [params] = useSearchParams()
  const { state } = useLocation()
  const [valeurs, setValeurs] = useState({ email: state?.email ?? '', password: '' })
  const [souvenir, setSouvenir] = useState(false)
  const [visible, setVisible] = useState(false)
  const [oubli, setOubli] = useState(params.has('oubli'))
  const [erreur, setErreur] = useState({ message: '', champs: {} })
  const [envoi, setEnvoi] = useState(false)

  if (pret && user) return <Navigate to="/" replace />
  if (oubli) return <Oubli email={valeurs.email} onRetour={() => setOubli(false)} />

  const changer = (e) => setValeurs({ ...valeurs, [e.target.name]: e.target.value })
  const envoyer = async (e) => {
    e.preventDefault()
    setEnvoi(true)
    try {
      await connecter(valeurs, souvenir)
    } catch (err) {
      setErreur(lireErreur(err))
      setEnvoi(false)
    }
  }

  return (
    <Cadre onSubmit={envoyer} sousTitre="Connectez-vous à votre espace de gestion">
      {erreur.message ? <Message type="erreur">{erreur.message}</Message>
        : state?.change ? <Message>Mot de passe changé pour {state.email}. Connectez-vous avec le nouveau mot de passe.</Message>
          : bandeau('Veuillez entrer vos identifiants pour accéder au stock')}
      <div className="space-y-4">
        <Champ label="Adresse e-mail" name="email" type="email" autoComplete="username" autoFocus={!state?.change} required icone={Mail}
          placeholder="exemple@gesstock.ma" value={valeurs.email} onChange={changer} erreur={erreur.champs.email} />
        <ChampMotDePasse label="Mot de passe" name="password" autoComplete="current-password" autoFocus={!!state?.change}
          value={valeurs.password} onChange={changer} erreur={erreur.champs.password} visible={visible} onBasculer={() => setVisible(!visible)} />
      </div>
      <div className="my-4 flex flex-wrap items-center justify-between gap-x-4 text-sm">
        <label className="flex min-h-9 cursor-pointer items-center gap-2">
          <input type="checkbox" className="size-4 accent-connexion" checked={souvenir} onChange={(e) => setSouvenir(e.target.checked)} />
          Se souvenir de moi
        </label>
        <button type="button" className="min-h-9 text-connexion hover:underline" onClick={() => setOubli(true)}>Mot de passe oublié ?</button>
      </div>
      <button type="submit" className="bouton-principal min-h-11 w-full !bg-connexion hover:!brightness-90" disabled={envoi}>
        {envoi ? 'Connexion…' : <>Se connecter à GesStock<ArrowRight className="size-4" aria-hidden="true" /></>}
      </button>
    </Cadre>
  )
}
