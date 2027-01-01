import { BOOKS } from "./catalog.ts"
import { capitalize, formatDay, monthLabel } from "./dates.ts"
import { formatCents } from "./money.ts"
import type { Analysis, BookId, Budget, Entry } from "./types.ts"

export type ExportFormat = "pdf" | "csv" | "xlsx"

function monthEntries(entries: Entry[], book: BookId, month: string): Entry[] {
  return entries
    .filter((e) => e.book === book && e.date.startsWith(month))
    .sort((a, b) => a.date.localeCompare(b.date) || a.label.localeCompare(b.label, "fr"))
}

function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.rel = "noopener"
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

function escapeCsv(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

export function buildTextSummary(input: {
  book: BookId
  month: string
  analysis: Analysis
  entries: Entry[]
  budgets: Budget[]
}): string {
  const { book, month, analysis, entries, budgets } = input
  const rows = monthEntries(entries, book, month)
  const lines: string[] = [
    `Tenue — décompte ${BOOKS[book].label}`,
    capitalize(monthLabel(month)),
    "",
    `Entrées: ${formatCents(analysis.inCents)}`,
    `Sorties: ${formatCents(analysis.outCents)}`,
    `Solde: ${formatCents(analysis.balanceCents, { sign: true })}`,
    "",
  ]

  if (budgets.length > 0) {
    lines.push("Budgets:")
    for (const b of budgets.filter((x) => x.book === book)) {
      const spent =
        analysis.postes.find((p) => p.kind === "out" && p.category === b.category)?.cents ?? 0
      lines.push(
        `- ${b.category}: ${formatCents(spent)} / ${formatCents(b.targetCents)}${
          spent > b.targetCents ? " (dépassé)" : ""
        }`,
      )
    }
    lines.push("")
  }

  lines.push("Mouvements:")
  if (rows.length === 0) {
    lines.push("(aucune ligne)")
  } else {
    for (const e of rows) {
      const amount = formatCents(e.kind === "in" ? e.cents : -e.cents, { sign: true })
      lines.push(`${e.date} | ${e.kind === "in" ? "Entrée" : "Sortie"} | ${e.category} | ${e.label} | ${amount}`)
    }
  }

  lines.push("")
  lines.push("Généré localement par Tenue. Aucune donnée n'a été envoyée à un serveur.")
  return lines.join("\n")
}

export function exportCsv(input: {
  book: BookId
  month: string
  analysis: Analysis
  entries: Entry[]
}): void {
  const { book, month, analysis, entries } = input
  const rows = monthEntries(entries, book, month)
  const header = ["Date", "Sens", "Poste", "Libellé", "Montant CHF"]
  const body = rows.map((e) => {
    const amount = (e.kind === "in" ? e.cents : -e.cents) / 100
    return [
      e.date,
      e.kind === "in" ? "Entrée" : "Sortie",
      e.category,
      e.label,
      amount.toFixed(2).replace(".", ","),
    ].map(escapeCsv)
  })
  const summary = [
    ["Livre", BOOKS[book].label],
    ["Mois", capitalize(monthLabel(month))],
    ["Entrées", (analysis.inCents / 100).toFixed(2).replace(".", ",")],
    ["Sorties", (analysis.outCents / 100).toFixed(2).replace(".", ",")],
    ["Solde", (analysis.balanceCents / 100).toFixed(2).replace(".", ",")],
    [],
  ]
  const csv = [
    ...summary.map((r) => r.map(escapeCsv).join(";")),
    header.map(escapeCsv).join(";"),
    ...body.map((r) => r.join(";")),
  ].join("\r\n")

  downloadBlob(
    `tenue-${book}-${month}.csv`,
    new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }),
  )
}

/** SpreadsheetML (Excel XML) — s'ouvre dans Excel sans dépendance. */
export function exportExcelXml(input: {
  book: BookId
  month: string
  analysis: Analysis
  entries: Entry[]
}): void {
  const { book, month, analysis, entries } = input
  const rows = monthEntries(entries, book, month)

  const cell = (value: string | number, type: "String" | "Number" = "String") =>
    type === "Number"
      ? `<Cell><Data ss:Type="Number">${value}</Data></Cell>`
      : `<Cell><Data ss:Type="String">${escapeXml(String(value))}</Data></Cell>`

  const row = (cells: string) => `<Row>${cells}</Row>`

  const xmlRows = [
    row(cell("Tenue — décompte") + cell(BOOKS[book].label)),
    row(cell("Mois") + cell(capitalize(monthLabel(month)))),
    row(cell("Entrées") + cell(analysis.inCents / 100, "Number")),
    row(cell("Sorties") + cell(analysis.outCents / 100, "Number")),
    row(cell("Solde") + cell(analysis.balanceCents / 100, "Number")),
    row(""),
    row(cell("Date") + cell("Sens") + cell("Poste") + cell("Libellé") + cell("Montant CHF")),
    ...rows.map((e) =>
      row(
        cell(e.date) +
          cell(e.kind === "in" ? "Entrée" : "Sortie") +
          cell(e.category) +
          cell(e.label) +
          cell((e.kind === "in" ? e.cents : -e.cents) / 100, "Number"),
      ),
    ),
  ].join("")

  const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Worksheet ss:Name="Décompte">
  <Table>
   ${xmlRows}
  </Table>
 </Worksheet>
</Workbook>`

  downloadBlob(
    `tenue-${book}-${month}.xls`,
    new Blob([xml], { type: "application/vnd.ms-excel" }),
  )
}

export function exportPdfPrint(input: {
  book: BookId
  month: string
  analysis: Analysis
  entries: Entry[]
  budgets: Budget[]
}): void {
  const { book, month, analysis, entries, budgets } = input
  const rows = monthEntries(entries, book, month)
  const bookBudgets = budgets.filter((b) => b.book === book)

  const budgetHtml =
    bookBudgets.length === 0
      ? ""
      : `<h2>Budgets</h2><ul>${bookBudgets
          .map((b) => {
            const spent =
              analysis.postes.find((p) => p.kind === "out" && p.category === b.category)?.cents ?? 0
            const over = spent > b.targetCents
            return `<li>${escapeXml(b.category)}: ${formatCents(spent)} / ${formatCents(b.targetCents)}${
              over ? " <strong>(dépassé)</strong>" : ""
            }</li>`
          })
          .join("")}</ul>`

  const tableRows =
    rows.length === 0
      ? `<tr><td colspan="5">Aucune ligne ce mois-ci.</td></tr>`
      : rows
          .map(
            (e) => `<tr>
        <td>${escapeXml(formatDay(e.date))}</td>
        <td>${e.kind === "in" ? "Entrée" : "Sortie"}</td>
        <td>${escapeXml(e.category)}</td>
        <td>${escapeXml(e.label)}</td>
        <td style="text-align:right;font-family:monospace">${escapeXml(
          formatCents(e.kind === "in" ? e.cents : -e.cents, { sign: true }),
        )}</td>
      </tr>`,
          )
          .join("")

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>Décompte ${escapeXml(BOOKS[book].label)} — ${escapeXml(capitalize(monthLabel(month)))}</title>
  <style>
    body { font-family: system-ui, sans-serif; color: #1c1916; margin: 2rem; max-width: 800px; }
    h1 { font-size: 1.4rem; margin-bottom: 0.25rem; }
    h2 { font-size: 1.1rem; margin-top: 1.5rem; }
    .muted { color: #4a453e; font-size: 0.9rem; }
    .totals { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin: 1rem 0; }
    .card { border: 1px solid #d4ccbf; border-radius: 8px; padding: 0.75rem 1rem; }
    table { width: 100%; border-collapse: collapse; margin-top: 0.5rem; font-size: 0.9rem; }
    th, td { border-bottom: 1px solid #d4ccbf; padding: 0.4rem 0.35rem; text-align: left; }
    th { font-weight: 600; }
    @media print { body { margin: 0; } }
  </style>
</head>
<body>
  <h1>Tenue — décompte ${escapeXml(BOOKS[book].label)}</h1>
  <p class="muted">${escapeXml(capitalize(monthLabel(month)))}</p>
  <div class="totals">
    <div class="card"><div class="muted">Entrées</div><div>${escapeXml(formatCents(analysis.inCents))}</div></div>
    <div class="card"><div class="muted">Sorties</div><div>${escapeXml(formatCents(analysis.outCents))}</div></div>
    <div class="card"><div class="muted">Solde</div><div>${escapeXml(formatCents(analysis.balanceCents, { sign: true }))}</div></div>
  </div>
  ${budgetHtml}
  <h2>Mouvements</h2>
  <table>
    <thead><tr><th>Date</th><th>Sens</th><th>Poste</th><th>Libellé</th><th>Montant</th></tr></thead>
    <tbody>${tableRows}</tbody>
  </table>
  <p class="muted" style="margin-top:2rem">Généré localement par Tenue. Choisissez « Enregistrer au format PDF » dans la boîte d'impression.</p>
  <script>window.onload = function () { window.print(); }</script>
</body>
</html>`

  const w = window.open("", "_blank", "noopener,noreferrer")
  if (!w) {
    alert("Autorisez les pop-ups pour générer le PDF.")
    return
  }
  w.document.open()
  w.document.write(html)
  w.document.close()
}

export function openMailtoSummary(text: string, book: BookId, month: string): void {
  const subject = encodeURIComponent(`Décompte Tenue — ${BOOKS[book].label} — ${capitalize(monthLabel(month))}`)
  const body = encodeURIComponent(
    text + "\n\n(Joignez le fichier exporté si vous l'avez téléchargé.)",
  )
  window.location.href = `mailto:?subject=${subject}&body=${body}`
}
