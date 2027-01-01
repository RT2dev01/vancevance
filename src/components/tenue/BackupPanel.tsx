import { useRef, useState } from "react"
import { primaryBtn, quietBtn } from "@/components/tenue/controls"
import { downloadBackup, parseBackup } from "@/lib/finance/backup"
import { useBook } from "@/lib/finance/store"

export function BackupPanel() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState("")
  const [confirmImport, setConfirmImport] = useState(false)
  const [pending, setPending] = useState<ReturnType<typeof parseBackup> | null>(null)

  const book = useBook((s) => s.book)
  const month = useBook((s) => s.month)
  const companyName = useBook((s) => s.companyName ?? "")
  const entries = useBook((s) => s.entries)
  const decisions = useBook((s) => s.decisions)
  const budgets = useBook((s) => s.budgets ?? [])
  const recurrings = useBook((s) => s.recurrings ?? [])

  function exportNow() {
    downloadBackup({ book, month, companyName, entries, decisions, budgets, recurrings })
    setMessage("Sauvegarde JSON téléchargée. Conservez-la hors du navigateur.")
  }

  function onFile(file: File | null) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = parseBackup(String(reader.result ?? ""))
        setPending(parsed)
        setConfirmImport(true)
        setMessage(
          `Fichier lu (${parsed.snapshot.entries.length} lignes). Confirmez pour remplacer les données de cet appareil.`,
        )
      } catch (e) {
        setPending(null)
        setConfirmImport(false)
        setMessage(e instanceof Error ? e.message : "Impossible de lire le fichier.")
      }
    }
    reader.readAsText(file)
  }

  function applyImport() {
    if (!pending) return
    useBook.setState({
      ...pending.snapshot,
      companyName: pending.snapshot.companyName ?? "",
      budgets: pending.snapshot.budgets ?? [],
      recurrings: pending.snapshot.recurrings ?? [],
      notice: "Sauvegarde restaurée sur cet appareil.",
    })
    setConfirmImport(false)
    setPending(null)
    setMessage("Restauration terminée.")
  }

  return (
    <section className="mt-10 rounded-2xl bg-sheet px-4 py-5 sm:px-6">
      <h2 className="text-xl font-medium tracking-tight">Sauvegarde</h2>
      <p className="mt-2 max-w-prose text-sm text-muted">
        Les données restent dans ce navigateur. Exportez régulièrement un fichier JSON pour ne
        pas les perdre (changement d'appareil, vidage du cache).
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" className={primaryBtn} onClick={exportNow}>
          Télécharger la sauvegarde
        </button>
        <button type="button" className={quietBtn} onClick={() => fileRef.current?.click()}>
          Restaurer depuis un fichier
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => onFile(e.target.files?.[0] ?? null)}
        />
      </div>
      {confirmImport && pending ? (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" className={primaryBtn} onClick={applyImport}>
            Confirmer la restauration
          </button>
          <button
            type="button"
            className={quietBtn}
            onClick={() => {
              setConfirmImport(false)
              setPending(null)
              setMessage("")
            }}
          >
            Annuler
          </button>
        </div>
      ) : null}
      {message ? (
        <p className="mt-3 text-sm text-muted" role="status">
          {message}
        </p>
      ) : null}
    </section>
  )
}
