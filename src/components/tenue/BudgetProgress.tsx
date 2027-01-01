import { useMemo } from "react"
import { formatCents } from "@/lib/finance/money"
import { useBook } from "@/lib/finance/store"
import type { Analysis } from "@/lib/finance/types"

type Props = {
  analysis: Analysis
  compact?: boolean
}

export function BudgetProgress({ analysis, compact = false }: Props) {
  const book = useBook((s) => s.book)
  const budgetsAll = useBook((s) => s.budgets)
  const budgets = useMemo(
    () => (budgetsAll ?? []).filter((b) => b.book === book),
    [budgetsAll, book],
  )

  if (budgets.length === 0) return null

  const spentByCategory = new Map<string, number>()
  for (const poste of analysis.postes) {
    if (poste.kind === "out") {
      spentByCategory.set(poste.category, poste.cents)
    }
  }

  const items = budgets.map((b) => {
    const spent = spentByCategory.get(b.category) ?? 0
    const ratio = b.targetCents > 0 ? spent / b.targetCents : 0
    const over = spent > b.targetCents
    const remaining = b.targetCents - spent
    return { ...b, spent, ratio, over, remaining }
  })

  return (
    <div className={compact ? "mt-4" : "mt-6"}>
      {!compact && <h3 className="text-sm font-medium text-muted">Budgets du mois</h3>}
      <ul className={`space-y-2 ${compact ? "mt-1" : "mt-2"}`}>
        {items.map((item) => (
          <li key={item.id} className="text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-medium">{item.category}</span>
              <span className={item.over ? "font-mono text-out" : "font-mono text-muted"}>
                {formatCents(item.spent)} / {formatCents(item.targetCents)}
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
              <div
                className={`h-full rounded-full ${item.over ? "bg-out" : "bg-in"}`}
                style={{ width: `${Math.min(100, item.ratio * 100)}%` }}
              />
            </div>
            {item.over ? (
              <p className="mt-0.5 text-xs text-out">
                Dépassé de {formatCents(item.spent - item.targetCents)}
              </p>
            ) : (
              <p className="mt-0.5 text-xs text-muted">
                Il reste {formatCents(item.remaining)}
              </p>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
