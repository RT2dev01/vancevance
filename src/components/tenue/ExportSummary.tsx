import { useId, useState } from "react"
import { Field, fieldClass, primaryBtn, quietBtn } from "@/components/tenue/controls"
import { bookDisplayName } from "@/lib/finance/labels"
import { analyze } from "@/lib/finance/analyze"
import { capitalize, monthLabel } from "@/lib/finance/dates"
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
  const companyName = useBook((s) => s.companyName ?? "")

  const [format, setFormat] = useState<ExportFormat>("pdf")
  const [done, setDone] = useState("")
  const [aiText, setAiText] = useState("")
  const [aiLoading, setAiLoading] = useState(false)

  const analysis = analyze({ entries, book, month, decisions })
  const hasLines = entries.some((e) => e.book === book && e.date.startsWith(month))
  const entity = bookDisplayName(book, companyName)
  const payload = { book, month, analysis, entries, budgets, companyName }

  function runExport() {
    try {
      if (format === "csv") {
        exportCsv(payload)
        setDone("Fichier CSV téléchargé.")
        return
      }
      if (format === "xlsx") {
        exportExcelXml(payload)
        setDone("Fichier Excel (.xls) téléchargé.")
        return
      }

      const result = exportPdfPrint(payload)
      if (!result.ok) {
        setDone(result.message)
        return
      }
      if (result.method === "html-download") {
        setDone(
          "Impression indisponible : un fichier HTML a été téléchargé. Ouvrez-le puis Ctrl+P → Enregistrer en PDF.",
        )
        return
      }
      setDone(
        "Boîte d'impression ouverte. Destination : « Enregistrer au format PDF » (pas l'imprimante).",
      )
    } catch (err) {
      setDone(
        err instanceof Error
          ? `Export impossible: ${err.message}`
          : "Export impossible sur cet appareil.",
      )
    }
  }

  function runPrintTest() {
    try {
      const before = Date.now()
      window.print()
      const elapsed = Date.now() - before
      // Si print() revient très vite sans dialogue, le navigateur peut l'avoir ignoré.
      if (elapsed < 30) {
        setDone(
          `Test impression: window.print() a répondu en ${elapsed} ms (dialogue probablement bloqué ou ignoré). Essayez Ctrl+P manuellement.`,
        )
      } else {
        setDone(
          `Test impression OK (${elapsed} ms). Si la boîte s'est ouverte, l'export PDF peut fonctionner.`,
        )
      }
    } catch (err) {
      setDone(
        err instanceof Error
          ? `Test impression échoué: ${err.message}`
          : "Test impression échoué (exception navigateur).",
      )
    }
  }

  function runEmail() {
    try {
      const text = buildTextSummary(payload)
      openMailtoSummary(text, book, month, companyName)
      setDone("Client e-mail ouvert avec le résumé. Joignez le fichier exporté si besoin.")
    } catch (err) {
      setDone(
        err instanceof Error
          ? `E-mail impossible: ${err.message}`
          : "Impossible d'ouvrir le client e-mail.",
      )
    }
  }

  async function runAi() {
    setAiLoading(true)
    setAiText("")
    setDone("")
    try {
      const textSummary = buildTextSummary(payload)
      const res = await fetch("/api/ai-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookLabel: entity,
          monthLabel: capitalize(monthLabel(month)),
          textSummary,
        }),
      })
      const data = (await res.json()) as { summary?: string; error?: string; source?: string }
      if (!res.ok || !data.summary) {
        setDone(data.error ?? "Impossible de générer le résumé IA.")
        return
      }
      setAiText(data.summary)
      setDone(
        data.source === "xai"
          ? "Résumé IA généré."
          : "Résumé local (pas de clé API configurée sur le serveur).",
      )
    } catch {
      setDone("Erreur réseau pendant le résumé IA.")
    } finally {
      setAiLoading(false)
    }
  }

  return (
    <section className="mt-10 rounded-2xl bg-sheet px-4 py-5 sm:px-6">
      <h2 className="text-xl font-medium tracking-tight">Décompte, e-mail & résumé IA</h2>
      <p className="mt-2 max-w-prose text-sm text-muted">
        Exportez le résumé du livre <strong>{entity}</strong> pour le mois affiché.
        PDF, CSV et Excel sont générés localement. Le résumé IA envoie uniquement le texte
        du décompte au serveur (pas vos identifiants) pour produire une lecture structurée.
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
        <button
          type="button"
          className={primaryBtn}
          onClick={runExport}
          disabled={!hasLines && format !== "pdf"}
        >
          Télécharger / générer
        </button>
        <button type="button" className={quietBtn} onClick={runEmail}>
          Ouvrir un e-mail avec le résumé
        </button>
        <button type="button" className={quietBtn} onClick={runAi} disabled={aiLoading}>
          {aiLoading ? "Résumé en cours…" : "Résumé IA"}
        </button>
        <button type="button" className={quietBtn} onClick={runPrintTest}>
          Test impression
        </button>
      </div>

      {done ? (
        <p className="mt-3 text-sm text-muted" role="status">
          {done}
        </p>
      ) : null}

      {aiText ? (
        <div className="mt-4 max-w-prose whitespace-pre-wrap rounded-xl border border-line bg-paper px-4 py-3 text-sm leading-relaxed">
          {aiText}
        </div>
      ) : null}
    </section>
  )
}
