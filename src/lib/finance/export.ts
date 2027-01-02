import { bookDisplayName } from "./labels.ts"
import { capitalize, formatDay, monthLabel } from "./dates.ts"
import { formatCents } from "./money.ts"
import type { Analysis, BookId, Budget, Entry } from "./types.ts"

export type ExportFormat = "pdf" | "csv" | "xlsx"

type ExportInput = {
  book: BookId
  month: string
  analysis: Analysis
  entries: Entry[]
  budgets?: Budget[]
  companyName?: string
}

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
    .replace(/&/g, "&")
    .replace(/</g, "<")
    .replace(/>/g, ">")
    .replace(/"/g, """)
}

function entityLabel(book: BookId, companyName?: string): string {
  return bookDisplayName(book, companyName)
}

function slugPart(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40)
}

export function buildTextSummary(input: ExportInput): string {
  const { book, month, analysis, entries, budgets = [], companyName } = input
  const label = entityLabel(book, companyName)
  const rows = monthEntries(entries, book, month)
  const lines: string[] = [
    `Cockpit — décompte ${label}`,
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
  lines.push("Généré localement par Cockpit. Aucune donnée n'a été envoyée à un serveur.")
  return lines.join("\n")
}

export function exportCsv(input: ExportInput): void {
  const { book, month, analysis, entries, companyName } = input
  const label = entityLabel(book, companyName)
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
    ["Application", "Cockpit"],
    ["Livre / entité", label],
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

  const slug = slugPart(label) || book
  downloadBlob(
    `cockpit-${slug}-${month}.csv`,
    new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }),
  )
}

export function exportExcelXml(input: ExportInput): void {
  const { book, month, analysis, entries, companyName } = input
  const label = entityLabel(book, companyName)
  const rows = monthEntries(entries, book, month)

  const cell = (value: string | number, type: "String" | "Number" = "String") =>
    type === "Number"
      ? `<Cell><Data ss:Type="Number">${value}</Data></Cell>`
      : `<Cell><Data ss:Type="String">${escapeXml(String(value))}</Data></Cell>`

  const row = (cells: string) => `<Row>${cells}</Row>`

  const xmlRows = [
    row(cell("Cockpit — décompte") + cell(label)),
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

  const slug = slugPart(label) || book
  downloadBlob(
    `cockpit-${slug}-${month}.xls`,
    new Blob([xml], { type: "application/vnd.ms-excel" }),
  )
}

function buildPdfHtml(input: ExportInput): string {
  const { book, month, analysis, entries, budgets = [], companyName } = input
  const label = entityLabel(book, companyName)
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

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>Décompte ${escapeXml(label)} — ${escapeXml(capitalize(monthLabel(month)))}</title>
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
    @media print {
      body { margin: 0; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <h1>Cockpit — décompte ${escapeXml(label)}</h1>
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
  <p class="muted" style="margin-top:2rem">Généré localement par Cockpit. Dans la boîte d'impression, choisissez « Enregistrer au format PDF ».</p>
</body>
</html>`
}

/** Ouvre le dialogue d'impression via un iframe (pas de pop-up bloquée). */
export function exportPdfPrint(input: ExportInput): void {
  const html = buildPdfHtml(input)
  const iframe = document.createElement("iframe")
  iframe.setAttribute("title", "Impression PDF Cockpit")
  iframe.style.position = "fixed"
  iframe.style.right = "0"
  iframe.style.bottom = "0"
  iframe.style.width = "0"
  iframe.style.height = "0"
  iframe.style.border = "0"
  iframe.style.opacity = "0"
  iframe.style.pointerEvents = "none"
  document.body.appendChild(iframe)

  const doc = iframe.contentDocument ?? iframe.contentWindow?.document
  if (!doc) {
    iframe.remove()
    // Repli : télécharger le HTML (l'utilisateur peut l'ouvrir et imprimer).
    const slug = slugPart(entityLabel(input.book, input.companyName)) || input.book
    downloadBlob(
      `cockpit-${slug}-${input.month}.html`,
      new Blob([html], { type: "text/html;charset=utf-8" }),
    )
    return
  }

  doc.open()
  doc.write(html)
  doc.close()

  const win = iframe.contentWindow
  if (!win) {
    iframe.remove()
    return
  }

  const cleanup = () => {
    setTimeout(() => iframe.remove(), 1000)
  }

  // Attendre le chargement des styles avant print.
  const trigger = () => {
    try {
      win.focus()
      win.print()
    } finally {
      cleanup()
    }
  }

  if (doc.readyState === "complete") {
    setTimeout(trigger, 50)
  } else {
    iframe.onload = () => setTimeout(trigger, 50)
  }
}

export function openMailtoSummary(
  text: string,
  book: BookId,
  month: string,
  companyName?: string,
): void {
  const label = entityLabel(book, companyName)
  const subject = encodeURIComponent(`Décompte Cockpit — ${label} — ${capitalize(monthLabel(month))}`)
  const body = encodeURIComponent(
    text + "\n\n(Joignez le fichier exporté si vous l'avez téléchargé.)",
  )
  window.location.href = `mailto:?subject=${subject}&body=${body}`
}
