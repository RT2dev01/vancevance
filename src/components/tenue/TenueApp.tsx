import { useEffect, useId, useState, type FormEvent } from "react"
import { Ledger } from "@/components/tenue/Ledger"
import { Reading } from "@/components/tenue/Reading"
import { Field, fieldClass, primaryBtn, quietBtn } from "@/components/tenue/controls"
import { BOOKS } from "@/lib/finance/catalog"
import { capitalize, monthLabel, shiftMonth } from "@/lib/finance/dates"
import { formatCents } from "@/lib/finance/money"
import { analyze } from "@/lib/finance/analyze"
import { initialBook, useBook } from "@/lib/finance/store"
import {
  changePassword,
  createVault,
  eraseVault,
  lockVault,
  openVault,
  recoverVault,
  scrubPlaintext,
  vaultExists,
  vaultHasRecovery,
} from "@/lib/finance/vault"
import type { BookId } from "@/lib/finance/types"

type Phase = "boot" | "create" | "unlock" | "open"

export function TenueApp() {
  const [phase, setPhase] = useState<Phase>("boot")

  useEffect(() => {
    scrubPlaintext()
    setPhase(vaultExists() ? "unlock" : "create")
  }, [])

  function closeBook() {
    lockVault()
    useBook.setState({ ...initialBook, notice: "" })
    setPhase(vaultExists() ? "unlock" : "create")
  }

  function abandonBook() {
    eraseVault()
    useBook.setState({ ...initialBook, notice: "" })
    setPhase("create")
  }

  if (phase !== "open") {
    return <Gate phase={phase} onOpen={() => setPhase("open")} onAbandon={abandonBook} />
  }

  return <Book onLock={closeBook} />
}

function Gate({
  phase,
  onOpen,
  onAbandon,
}: {
  phase: Phase
  onOpen: () => void
  onAbandon: () => void
}) {
  const nameId = useId()
  const passwordId = useId()
  const confirmId = useId()
  const codeId = useId()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [code, setCode] = useState("")
  const [recoveryCode, setRecoveryCode] = useState("")
  const [copied, setCopied] = useState(false)
  const [recovering, setRecovering] = useState(false)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const creating = phase !== "unlock"

  function resetFields() {
    setUsername("")
    setPassword("")
    setConfirm("")
    setCode("")
    setError("")
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const name = username.trim()
    const secret = password.trim()
    if (!name) {
      setError("Indiquez un nom d'utilisateur.")
      return
    }
    if (secret.length < 8) {
      setError("Huit caractères au minimum pour le mot de passe.")
      return
    }
    if ((creating || recovering) && secret !== confirm.trim()) {
      setError("Les deux mots de passe diffèrent.")
      return
    }
    setBusy(true)
    setError("")
    await new Promise((resolve) => setTimeout(resolve, 0))
    try {
      if (creating) {
        const nextCode = await createVault(name, secret, initialBook)
        useBook.setState({ ...initialBook, notice: "" })
        resetFields()
        setRecoveryCode(nextCode)
      } else if (recovering) {
        const snapshot = await recoverVault(code, name, secret)
        useBook.getState().replaceBook(snapshot)
        resetFields()
        setRecovering(false)
        onOpen()
      } else {
        const snapshot = await openVault(name, secret)
        useBook.getState().replaceBook(snapshot)
        resetFields()
        onOpen()
      }
      setBusy(false)
    } catch {
      setError(
        creating
          ? "Le livre n'a pas pu être chiffré."
          : recovering
            ? "Ce code de secours n'ouvre pas le livre."
            : "Ce nom ou ce mot de passe n'ouvre pas le livre.",
      )
      setBusy(false)
    }
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(recoveryCode)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  if (recoveryCode) {
    return (
      <main className="min-h-dvh bg-paper px-4 py-8 text-ink sm:px-8 sm:py-12">
        <div className="mx-auto max-w-xl">
          <h1 className="text-lg font-medium">Tenue des comptes</h1>
          <p className="mt-4 max-w-prose">
            Notez ce code de secours. Il ne sera plus affiché. Il rouvre le livre si le mot de passe est perdu. Il n'est pas enregistré en clair.
          </p>
          <p className="mt-8 flex flex-wrap gap-x-3 gap-y-2 font-mono text-lg">
            {recoveryCode.split("-").map((group, index) => (
              <span key={`${group}-${index}`}>{group}</span>
            ))}
          </p>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
            <button type="button" className={quietBtn} onClick={() => void copyCode()}>
              {copied ? "Copié" : "Copier"}
            </button>
            <button
              type="button"
              className={primaryBtn}
              onClick={() => {
                setRecoveryCode("")
                setCopied(false)
                onOpen()
              }}
            >
              C'est noté
            </button>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-dvh bg-paper px-4 py-8 text-ink sm:px-8 sm:py-12">
      <div className="mx-auto max-w-xl">
        <h1 className="text-lg font-medium">Tenue des comptes</h1>
        <p className="mt-4 max-w-prose">
          {phase === "boot"
            ? "Ouverture…"
            : recovering
              ? vaultHasRecovery()
                ? "Le code de secours rouvre les lignes de cet onglet. Posez ensuite un nouveau mot de passe. Le même code reste valable."
                : "Ce livre n'a pas de code de secours. Sans le mot de passe, ses lignes sont perdues."
              : creating
                ? "Choisissez un nom d'utilisateur et un mot de passe. Un code de secours s'affiche ensuite, une seule fois. Ils ne sont pas enregistrés."
                : "Ce livre est chiffré dans cet onglet. Le nom et le mot de passe ne sont pas enregistrés ici."}
        </p>
        {phase === "boot" || (recovering && !vaultHasRecovery()) ? (
          recovering ? (
            <div className="mt-8 flex flex-wrap gap-x-6">
              <button type="button" className={primaryBtn} onClick={onAbandon}>
                Effacer et recommencer
              </button>
              <button type="button" className={quietBtn} onClick={() => setRecovering(false)}>
                Retour
              </button>
            </div>
          ) : null
        ) : (
          <form className="mt-8 flex max-w-sm flex-col gap-4" onSubmit={submit}>
            {recovering ? (
              <Field id={codeId} label="Code de secours">
                <input
                  id={codeId}
                  className={fieldClass}
                  type="text"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={code}
                  disabled={busy}
                  onChange={(event) => setCode(event.target.value)}
                />
              </Field>
            ) : null}
            <Field id={nameId} label="Nom d'utilisateur">
              <input
                id={nameId}
                className={fieldClass}
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                value={username}
                disabled={busy}
                onChange={(event) => setUsername(event.target.value)}
              />
            </Field>
            <Field id={passwordId} label={recovering ? "Nouveau mot de passe" : "Mot de passe"}>
              <input
                id={passwordId}
                className={fieldClass}
                type="password"
                autoComplete={creating || recovering ? "new-password" : "current-password"}
                value={password}
                disabled={busy}
                onChange={(event) => setPassword(event.target.value)}
              />
            </Field>
            {creating || recovering ? (
              <Field id={confirmId} label="Même mot de passe">
                <input
                  id={confirmId}
                  className={fieldClass}
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  disabled={busy}
                  onChange={(event) => setConfirm(event.target.value)}
                />
              </Field>
            ) : null}
            {error ? <p>{error}</p> : null}
            <button type="submit" className={primaryBtn} disabled={busy}>
              {busy ? "Chiffrement…" : creating ? "Chiffrer le livre" : recovering ? "Reprendre le livre" : "Ouvrir"}
            </button>
            <p className="text-sm text-muted">
              {creating
                ? "Une autre personne qui ouvre le lien ne voit pas ce livre. Mot de passe et code perdus: les lignes de cet onglet sont perdues."
                : recovering
                  ? "Sans le code, le livre de cet onglet ne se rouvre pas."
                  : "Fermer l'onglet efface le livre chiffré."}
            </p>
            {creating ? null : recovering ? (
              <div className="flex flex-wrap gap-x-6">
                <button
                  type="button"
                  className={quietBtn}
                  onClick={() => {
                    setRecovering(false)
                    setError("")
                  }}
                >
                  Retour
                </button>
                <button type="button" className={quietBtn} onClick={onAbandon}>
                  Effacer ce livre
                </button>
              </div>
            ) : (
              <button
                type="button"
                className={quietBtn}
                onClick={() => {
                  setRecovering(true)
                  setError("")
                }}
              >
                Mot de passe perdu
              </button>
            )}
          </form>
        )}
      </div>
    </main>
  )
}

function Book({ onLock }: { onLock: () => void }) {
  const book = useBook((state) => state.book)
  const month = useBook((state) => state.month)
  const entries = useBook((state) => state.entries)
  const decisions = useBook((state) => state.decisions)
  const setBook = useBook((state) => state.setBook)
  const setMonth = useBook((state) => state.setMonth)
  const clearBook = useBook((state) => state.clearBook)

  const [confirmClear, setConfirmClear] = useState(false)
  const [changing, setChanging] = useState(false)
  const nameId = useId()
  const currentId = useId()
  const nextId = useId()
  const confirmId = useId()
  const [username, setUsername] = useState("")
  const [current, setCurrent] = useState("")
  const [next, setNext] = useState("")
  const [confirmNext, setConfirmNext] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const analysis = analyze({ entries, book, month, decisions })
  const hasLines = entries.some((entry) => entry.book === book)

  function chooseBook(nextBook: BookId) {
    setConfirmClear(false)
    setChanging(false)
    setBook(nextBook)
  }

  async function submitPassword(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const name = username.trim()
    const secret = next.trim()
    if (!name) {
      setError("Indiquez le nom d'utilisateur.")
      return
    }
    if (secret.length < 8) {
      setError("Huit caractères au minimum pour le nouveau mot de passe.")
      return
    }
    if (secret !== confirmNext.trim()) {
      setError("Les deux mots de passe diffèrent.")
      return
    }
    setBusy(true)
    setError("")
    await new Promise((resolve) => setTimeout(resolve, 0))
    try {
      await changePassword(name, current.trim(), secret)
      setUsername("")
      setCurrent("")
      setNext("")
      setConfirmNext("")
      setChanging(false)
      setBusy(false)
    } catch {
      setError("Ce nom ou ce mot de passe n'est pas celui du livre.")
      setBusy(false)
    }
  }

  return (
    <main className="min-h-dvh bg-paper px-4 py-8 text-ink sm:px-8 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <header>
          <h1 className="text-lg font-medium">Tenue des comptes</h1>
          <p className="mt-2 text-muted">{BOOKS[book].blurb}</p>
          <div className="mt-4 flex flex-wrap gap-x-6" role="group" aria-label="Livre">
            {(Object.keys(BOOKS) as BookId[]).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={book === id}
                className={
                  book === id
                    ? "min-h-11 border-b-2 border-ink text-ink"
                    : "min-h-11 border-b-2 border-transparent text-muted"
                }
                onClick={() => chooseBook(id)}
              >
                {BOOKS[id].label}
              </button>
            ))}
          </div>
        </header>

        <div className="mt-10 flex items-baseline justify-between gap-3">
          <button
            type="button"
            className="min-h-11 shrink-0 text-muted"
            onClick={() => setMonth(shiftMonth(month, -1))}
          >
            {capitalize(monthLabel(shiftMonth(month, -1)).split(" ")[0])}
          </button>
          <p className="min-w-0 text-center text-lg font-medium">{capitalize(monthLabel(month))}</p>
          <button
            type="button"
            className="min-h-11 shrink-0 text-muted"
            onClick={() => setMonth(shiftMonth(month, 1))}
          >
            {capitalize(monthLabel(shiftMonth(month, 1)).split(" ")[0])}
          </button>
        </div>

        <div className="mt-8">
          <p className="text-lg">{analysis.headline}</p>
          {analysis.count > 0 ? (
            <p className="mt-2 font-medium text-hero tabular-nums">{formatCents(Math.abs(analysis.balanceCents))}</p>
          ) : null}
          <p className="mt-4 max-w-prose">{analysis.support}</p>
          {analysis.comparison ? (
            <p className="mt-2 max-w-prose text-muted">{analysis.comparison}</p>
          ) : null}
        </div>

        <Ledger key={`ledger-${book}`} />
        <Reading key={`reading-${book}`} />

        <footer className="mt-16 max-w-prose border-t border-line pt-6">
          <p className="text-sm text-muted">
            {hasLines
              ? "Ces lignes sont chiffrées dans cet onglet. Fermer l'onglet les efface. Une autre personne qui ouvre le lien part d'un livre vide."
              : "Ce livre est vide et chiffré dans cet onglet. Il disparaît quand vous le fermez. Rien n'est envoyé."}
          </p>
          {changing ? (
            <form className="mt-4 flex max-w-sm flex-col gap-4" onSubmit={submitPassword}>
              <Field id={nameId} label="Nom d'utilisateur">
                <input
                  id={nameId}
                  className={fieldClass}
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  value={username}
                  disabled={busy}
                  onChange={(event) => setUsername(event.target.value)}
                />
              </Field>
              <Field id={currentId} label="Mot de passe actuel">
                <input
                  id={currentId}
                  className={fieldClass}
                  type="password"
                  autoComplete="current-password"
                  value={current}
                  disabled={busy}
                  onChange={(event) => setCurrent(event.target.value)}
                />
              </Field>
              <Field id={nextId} label="Nouveau mot de passe">
                <input
                  id={nextId}
                  className={fieldClass}
                  type="password"
                  autoComplete="new-password"
                  value={next}
                  disabled={busy}
                  onChange={(event) => setNext(event.target.value)}
                />
              </Field>
              <Field id={confirmId} label="Même mot de passe">
                <input
                  id={confirmId}
                  className={fieldClass}
                  type="password"
                  autoComplete="new-password"
                  value={confirmNext}
                  disabled={busy}
                  onChange={(event) => setConfirmNext(event.target.value)}
                />
              </Field>
              {error ? <p>{error}</p> : null}
              <p className="text-sm text-muted">
                {vaultHasRecovery()
                  ? "Le code de secours noté à la création reste valable."
                  : "Ce livre n'a pas de code de secours."}
              </p>
              <div className="flex flex-wrap gap-x-6">
                <button type="submit" className={primaryBtn} disabled={busy}>
                  {busy ? "Chiffrement…" : "Enregistrer"}
                </button>
                <button
                  type="button"
                  className={quietBtn}
                  onClick={() => {
                    setChanging(false)
                    setError("")
                  }}
                >
                  Annuler
                </button>
              </div>
            </form>
          ) : confirmClear ? (
            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
              <p>Effacer les lignes de ce livre dans cet onglet ?</p>
              <button
                type="button"
                className={primaryBtn}
                onClick={() => {
                  clearBook()
                  setConfirmClear(false)
                }}
              >
                Effacer
              </button>
              <button type="button" className={quietBtn} onClick={() => setConfirmClear(false)}>
                Annuler
              </button>
            </div>
          ) : (
            <div className="mt-2 flex flex-wrap gap-x-6">
              <button type="button" className={quietBtn} onClick={() => setConfirmClear(true)}>
                Vider ce livre
              </button>
              <button type="button" className={quietBtn} onClick={() => setChanging(true)}>
                Changer le mot de passe
              </button>
              <button type="button" className={quietBtn} onClick={onLock}>
                Fermer le livre
              </button>
            </div>
          )}
        </footer>
      </div>
    </main>
  )
}
