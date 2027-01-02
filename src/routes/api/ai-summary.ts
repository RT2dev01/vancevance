import { createFileRoute } from "@tanstack/react-router"

type Body = {
  bookLabel?: string
  monthLabel?: string
  textSummary?: string
}

function localSummary(text: string, bookLabel: string, month: string): string {
  const lines = text.split("\n").filter(Boolean)
  const inLine = lines.find((l) => l.startsWith("Entrées:"))
  const outLine = lines.find((l) => l.startsWith("Sorties:"))
  const soldeLine = lines.find((l) => l.startsWith("Solde:"))
  const budgetLines = lines.filter((l) => l.startsWith("- ") && l.includes("/"))
  const overs = budgetLines.filter((l) => l.includes("dépassé"))

  const parts: string[] = [
    `## Lecture — ${bookLabel} · ${month}`,
    "",
    "### Solde",
    [inLine, outLine, soldeLine].filter(Boolean).join(" · ") || "Totaux non fournis.",
    "",
  ]

  if (budgetLines.length) {
    parts.push("### Budgets")
    if (overs.length) {
      parts.push("Dépassements :")
      parts.push(...overs.map((l) => `• ${l.slice(2)}`))
    } else {
      parts.push("Aucun dépassement détecté sur les budgets définis.")
    }
    parts.push("")
  }

  parts.push("### 3 actions")
  parts.push("1. Exporter le décompte (PDF ou CSV) et l'archiver pour le mois.")
  parts.push("2. Ajuster les postes dépassés ou relever le budget si le niveau est volontaire.")
  parts.push("3. Vérifier les ordres permanents actifs avant le prochain mois.")
  parts.push("")
  parts.push(
    "_Résumé local (sans clé API). Les montants ci-dessus viennent uniquement de votre export Tréso._",
  )
  return parts.join("\n")
}

async function xaiSummary(text: string, bookLabel: string, month: string): Promise<string | null> {
  const key = process.env.XAI_API_KEY
  if (!key) return null

  const system = `Tu es l'assistant de lecture des comptes pour l'app Tréso (CHF, livres Foyer/Entreprise).
Réponds en français, ton sobre. Structure:
- **Solde** (1 phrase + totaux)
- **Postes qui pèsent**
- **Budgets** (dépassements)
- **3 actions concrètes**
N'invente aucun montant. Base-toi uniquement sur le décompte fourni.`

  const user = `Livre: ${bookLabel}\nMois: ${month}\n\nDécompte:\n${text}`

  const res = await fetch("https://api.x.ai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: "grok-4-1-fast-non-reasoning",
      temperature: 0.3,
      max_tokens: 900,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  })

  if (!res.ok) return null
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[]
  }
  const content = data.choices?.[0]?.message?.content?.trim()
  return content || null
}

export const Route = createFileRoute("/api/ai-summary")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = (await request.json()) as Body
          const text = (body.textSummary ?? "").trim()
          const bookLabel = body.bookLabel ?? "Livre"
          const month = body.monthLabel ?? "Mois"

          if (!text) {
            return Response.json({ error: "Décompte vide." }, { status: 400 })
          }

          // Cap payload size
          const clipped = text.slice(0, 12000)
          const ai = await xaiSummary(clipped, bookLabel, month)
          if (ai) {
            return Response.json({ summary: ai, source: "xai" })
          }

          return Response.json({
            summary: localSummary(clipped, bookLabel, month),
            source: "local",
          })
        } catch {
          return Response.json({ error: "Échec du résumé." }, { status: 500 })
        }
      },
    },
  },
})
