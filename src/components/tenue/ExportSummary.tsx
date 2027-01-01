import { useId, useState } from "react"
import { Field, fieldClass, primaryBtn, quietBtn } from "@/components/tenue/controls"
import { BOOKS } from "@/lib/finance/catalog"
import { analyze } from "@/lib/finance/analyze"
import {
  buildTextSummary,
  exportCsv,
  exportExcelXml,
  exportPdfPrint,
  openMailtoSummary,
  type ExportFormat,
} from "@/lib/finance/export"
import { useBook } from "@/lib/finance/store"

export function ExportSummary() {
  const id = useId()
  const book = useBook((s) => s.book)
  const month = useBook((s) => s.month)
  const entries = useBook((s) => s.entries)
  const decisions = useBook((s) => s.decisions)
  const budgets = useBook((s) => s.budgets ?? [])

  const [format, setFormat] = useState<ExportFormat>("pdf")
  const [done, setDone] = useState("")

  const analysis = analyze({ entries, book, month, decisions })
  const hasLines = entries.some((e) => e.book === book && e.date.startsWith(month))

  function runExport() {
    const payload = { book, month, analysis, entries, budgets }
    if (format === "csv") {
      exportCsv(payload)
      setDone("Fichier CSV téléchargé.")
    } else if (format === "xlsx") {
      exportExcelXml(payload)
      setDone("Fichier Excel (.xls) téléchargé.")
    } else {
      exportPdfPrint(payload)
      setDone("Fenêtre d'impression ouverte — choisissez « Enregistrer au format PDF ».")
    }
  }

  function runEmail() {
    const text = buildTextSummary({ book, month, analysis, entries, budgets })
    openMailtoSummary(text, book, month)
    setDone("Client e-mail ouvert avec le résumé. Joignez le fichier exporté si besoin.")
  }

  return (
    <section className="mt-10 rounded-2xl bg-sheet px-4 py-5 sm:px-6">
      <h2 className="text-xl font-medium tracking-tight">Décompte & e-mail</h2>
      <p className="mt-2 max-w-prose text-sm text-muted">
        Exportez le résumé du livre <strong>{BOOKS[book].label}</strong> pour le mois affiché.
        Tout reste sur cet appareil : le PDF, le CSV ou l'Excel sont générés localement.
        Pour l'e-mail, votre client de messagerie s'ouvre avec le texte ; joignez le fichier
        téléchargé si vous le souhaitez.
      </p>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
        <Field id={`${id}-format`} label="Format">
          <select
            id={`${id}-format`}
            className={fieldClass}
            value={format}
            onChange={(e) => setFormat(e.target.value as ExportFormat)}
          >
            <option value="pdf">PDF (via impression)</option>
            <option value="csv">CSV (Excel / tableur)</option>
            <option value="xlsx">Excel XML (.xls)</option>
          </select>
        </Field>
        <button type="button" className={primaryBtn} onClick={runExport} disabled={!hasLines && format !== "pdf"}>
          Télécharger / générer
        </button>
        <button type="button" className={quietBtn} onClick={runEmail}>
          Ouvrir un e-mail avec le résumé
        </button>
      </div>

      {done ? (
        <p className="mt-3 text-sm text-muted" role="status">
          {done}
        </p>
      ) : null}
    </section>
  )
}
