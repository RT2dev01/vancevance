import { bookDisplayName } from "./labels.ts"
import { capitalize, formatDay, monthLabel } from "./dates.ts"
import { formatCents } from "./money.ts"
import type { Analysis, BookId, Budget, Entry } from "./types.ts"

export type ExportFormat = "pdf" | "csv" | "xlsx"

export type PrintResult =
  | { ok: true; method: "print" | "html-download" }
  | { ok: false; message: string }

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
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

function escapeCsv(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

function escapeHtml(value: string): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function escapeXml(value: string): string {
  return escapeHtml(value)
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

const PRINT_CSS = `
@page {
  size: A4;
  margin: 14mm 12mm 16mm 12mm;
}

@media print {
  html, body {
    background: #fff !important;
    color: #111 !important;
    margin: 0 !important;
    padding: 0 !important;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* Masquer toute l'UI de l'app */
  body > *:not(#cockpit-print-root) {
    display: none !important;
  }

  #cockpit-print-root {
    display: block !important;
    position: static !important;
    left: auto !important;
    top: auto !important;
    width: 100% !important;
    max-width: none !important;
    margin: 0 !important;
    padding: 0 !important;
    background: #fff !important;
    color: #111 !important;
    font-family: "Segoe UI", system-ui, -apple-system, sans-serif !important;
    font-size: 10.5pt !important;
    line-height: 1.35 !important;
  }

  #cockpit-print-root .print-header {
    margin: 0 0 12pt;
    padding-bottom: 8pt;
    border-bottom: 1.5pt solid #222;
  }

  #cockpit-print-root .doc-kind {
    margin: 0 0 4pt;
    font-size: 8.5pt;
    font-weight: 600;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #555 !important;
  }

  #cockpit-print-root .entity {
    margin: 0 0 2pt;
    font-size: 16pt;
    font-weight: 700;
    line-height: 1.15;
    color: #111 !important;
  }

  #cockpit-print-root .period {
    margin: 0;
    font-size: 10pt;
    color: #444 !important;
  }

  #cockpit-print-root .totals {
    display: grid !important;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 8pt;
    margin: 12pt 0;
    page-break-inside: avoid;
  }

  #cockpit-print-root .card {
    border: 0.75pt solid #ccc;
    border-radius: 4pt;
    padding: 6pt 8pt;
    background: #fafafa !important;
  }

  #cockpit-print-root .card .muted {
    font-size: 8pt;
    color: #666 !important;
    margin-bottom: 2pt;
  }

  #cockpit-print-root .card .value {
    font-size: 12pt;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  #cockpit-print-root h2 {
    margin: 14pt 0 6pt;
    font-size: 11pt;
    font-weight: 700;
    page-break-after: avoid;
  }

  #cockpit-print-root ul {
    margin: 0 0 8pt;
    padding-left: 14pt;
  }

  #cockpit-print-root li {
    margin: 2pt 0;
  }

  #cockpit-print-root table {
    width: 100%;
    border-collapse: collapse;
    font-size: 9pt;
    table-layout: fixed;
  }

  #cockpit-print-root thead {
    display: table-header-group;
  }

  #cockpit-print-root tr {
    page-break-inside: avoid;
  }

  #cockpit-print-root th,
  #cockpit-print-root td {
    border-bottom: 0.5pt solid #ddd;
    padding: 4pt 5pt;
    text-align: left;
    vertical-align: top;
    word-wrap: break-word;
  }

  #cockpit-print-root th {
    font-weight: 700;
    font-size: 8pt;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: #444 !important;
    border-bottom: 1pt solid #222;
  }

  #cockpit-print-root td.num,
  #cockpit-print-root th.num {
    text-align: right;
    font-variant-numeric: tabular-nums;
    font-family: ui-monospace, "Cascadia Mono", Consolas, monospace;
  }

  #cockpit-print-root col.c-date { width: 14%; }
  #cockpit-print-root col.c-sens { width: 12%; }
  #cockpit-print-root col.c-poste { width: 18%; }
  #cockpit-print-root col.c-label { width: 36%; }
  #cockpit-print-root col.c-montant { width: 20%; }

  #cockpit-print-root .footer {
    margin-top: 16pt;
    padding-top: 8pt;
    border-top: 0.5pt solid #ccc;
    font-size: 8pt;
    color: #777 !important;
  }
}

/* Hors impression : hors écran */
#cockpit-print-root {
  position: absolute;
  left: -10000px;
  top: 0;
  width: 210mm;
  font-family: system-ui, sans-serif;
  color: #111;
  background: #fff;
}
`

export function buildTextSummary(input: ExportInput): string {
  const { book, month, analysis, entries, budgets = [], companyName } = input
  const label = entityLabel(book, companyName)
  const rows = monthEntries(entries, book, month)
  const lines: string[] = [
    "Décompte",
    label,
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
      lines.push(
        `${e.date} | ${e.kind === "in" ? "Entrée" : "Sortie"} | ${e.category} | ${e.label} | ${amount}`,
      )
    }
  }

  lines.push("")
  lines.push("Document généré avec Tréso. Aucune donnée n'a été envoyée à un serveur.")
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
    ["Entité", label],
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
    `decompte-${slug}-${month}.csv`,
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
    row(cell("Décompte") + cell(label)),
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
    `decompte-${slug}-${month}.xls`,
    new Blob([xml], { type: "application/vnd.ms-excel" }),
  )
}

function buildPdfBodyHtml(input: ExportInput): string {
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
            return `<li>${escapeHtml(b.category)}: ${escapeHtml(formatCents(spent))} / ${escapeHtml(formatCents(b.targetCents))}${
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
        <td>${escapeHtml(formatDay(e.date))}</td>
        <td>${e.kind === "in" ? "Entrée" : "Sortie"}</td>
        <td>${escapeHtml(e.category)}</td>
        <td>${escapeHtml(e.label)}</td>
        <td class="num">${escapeHtml(
          formatCents(e.kind === "in" ? e.cents : -e.cents, { sign: true }),
        )}</td>
      </tr>`,
          )
          .join("")

  return `
  <header class="print-header">
    <p class="doc-kind">Décompte</p>
    <p class="entity">${escapeHtml(label)}</p>
    <p class="period">${escapeHtml(capitalize(monthLabel(month)))}</p>
  </header>
  <div class="totals">
    <div class="card"><div class="muted">Entrées</div><div class="value">${escapeHtml(formatCents(analysis.inCents))}</div></div>
    <div class="card"><div class="muted">Sorties</div><div class="value">${escapeHtml(formatCents(analysis.outCents))}</div></div>
    <div class="card"><div class="muted">Solde</div><div class="value">${escapeHtml(formatCents(analysis.balanceCents, { sign: true }))}</div></div>
  </div>
  ${budgetHtml}
  <h2>Mouvements</h2>
  <table>
    <colgroup>
      <col class="c-date" />
      <col class="c-sens" />
      <col class="c-poste" />
      <col class="c-label" />
      <col class="c-montant" />
    </colgroup>
    <thead>
      <tr>
        <th>Date</th>
        <th>Sens</th>
        <th>Poste</th>
        <th>Libellé</th>
        <th class="num">Montant</th>
      </tr>
    </thead>
    <tbody>${tableRows}</tbody>
  </table>
  <p class="footer">Document généré avec Tréso.</p>`
}

function downloadHtmlFallback(input: ExportInput, bodyHtml: string): PrintResult {
  const label = entityLabel(input.book, input.companyName)
  const slug = slugPart(label) || input.book
  const full = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>Décompte — ${escapeHtml(label)}</title>
  <style>${PRINT_CSS.replace(/#cockpit-print-root/g, "body").replace("body > *:not(#cockpit-print-root)", "body > .nope")}</style>
</head>
<body>${bodyHtml}</body>
</html>`
  try {
    downloadBlob(`decompte-${slug}-${input.month}.html`, new Blob([full], { type: "text/html;charset=utf-8" }))
    return { ok: true, method: "html-download" }
  } catch {
    return {
      ok: false,
      message: "Impossible d'ouvrir l'impression ni de télécharger le fichier HTML.",
    }
  }
}

export function exportPdfPrint(input: ExportInput): PrintResult {
  try {
    const bodyHtml = buildPdfBodyHtml(input)
    const STYLE_ID = "cockpit-print-style"
    const ROOT_ID = "cockpit-print-root"

    document.getElementById(STYLE_ID)?.remove()
    document.getElementById(ROOT_ID)?.remove()

    const style = document.createElement("style")
    style.id = STYLE_ID
    style.textContent = PRINT_CSS

    const root = document.createElement("div")
    root.id = ROOT_ID
    root.setAttribute("aria-hidden", "true")
    root.innerHTML = bodyHtml

    document.head.appendChild(style)
    document.body.appendChild(root)

    const cleanup = () => {
      try {
        style.remove()
        root.remove()
      } catch {
        /* ignore */
      }
    }

    const onAfterPrint = () => {
      window.removeEventListener("afterprint", onAfterPrint)
      cleanup()
    }
    window.addEventListener("afterprint", onAfterPrint)
    setTimeout(cleanup, 60_000)

    try {
      window.print()
      return { ok: true, method: "print" }
    } catch (err) {
      cleanup()
      window.removeEventListener("afterprint", onAfterPrint)
      const fallback = downloadHtmlFallback(input, bodyHtml)
      if (fallback.ok) return fallback
      return {
        ok: false,
        message:
          err instanceof Error
            ? `Impression impossible: ${err.message}`
            : "Impression impossible sur cet appareil.",
      }
    }
  } catch (err) {
    try {
      const bodyHtml = buildPdfBodyHtml(input)
      return downloadHtmlFallback(input, bodyHtml)
    } catch {
      return {
        ok: false,
        message:
          err instanceof Error
            ? `Erreur PDF: ${err.message}`
            : "Erreur inattendue lors de la génération PDF.",
      }
    }
  }
}

export function openMailtoSummary(
  text: string,
  book: BookId,
  month: string,
  companyName?: string,
): void {
  const label = entityLabel(book, companyName)
  const subject = encodeURIComponent(`Décompte — ${label} — ${capitalize(monthLabel(month))}`)
  const body = encodeURIComponent(
    text + "\n\n(Joignez le fichier exporté si vous l'avez téléchargé.)",
  )
  window.location.href = `mailto:?subject=${subject}&body=${body}`
}
