import { useId, useMemo, useState, type FormEvent } from "react"
import { BOOKS } from "@/lib/finance/catalog"
import { formatCents, parseCents } from "@/lib/finance/money"
import { useBook } from "@/lib/finance/store"
import type { Kind } from "@/lib/finance/types"
import { Field, fieldClass, primaryBtn, quietBtn } from "@/components/tenue/controls"

export function BudgetsAndRecurring() {
  const book = useBook((s) => s.book)
  const budgetsAll = useBook((s) => s.budgets)
  const recurringsAll = useBook((s) => s.recurrings)
  const budgets = useMemo(
    () => (budgetsAll ?? []).filter((b) => b.book === book),
    [budgetsAll, book],
  )
  const recurrings = useMemo(
    () => (recurringsAll ?? []).filter((r) => r.book === book),
    [recurringsAll, book],
  )
  const setBudget = useBook((s) => s.setBudget)
  const removeBudget = useBook((s) => s.removeBudget)
  const addRecurring = useBook((s) => s.addRecurring)
  const updateRecurring = useBook((s) => s.updateRecurring)
  const removeRecurring = useBook((s) => s.removeRecurring)

  const outCategories = BOOKS[book].out

  return (
    <section className="mt-10 rounded-2xl bg-sheet px-4 py-5 sm:px-6">
      <h2 className="text-xl font-medium tracking-tight">Budgets & ordres permanents</h2>

      <div className="mt-6">
        <h3 className="text-lg font-medium">Budgets mensuels</h3>
        <p className="mt-1 text-sm text-muted">
          Définissez un plafond pour un poste de sortie. Il s'affiche dans la lecture.
        </p>
        <BudgetForm categories={outCategories} onSave={setBudget} />
        {budgets.length > 0 && (
          <ul className="mt-4 space-y-2">
            {budgets.map((b) => (
              <li key={b.id} className="flex items-center justify-between text-sm">
                <span>
                  {b.category} — {formatCents(b.targetCents)}
                </span>
                <button type="button" className={quietBtn} onClick={() => removeBudget(b.category)}>
                  Retirer
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-10">
        <h3 className="text-lg font-medium">Ordres permanents</h3>
        <p className="mt-1 text-sm text-muted">
          Créez une écriture récurrente. Les lignes sont générées automatiquement jusqu'à la date de fin (ou 18 mois si aucune).
        </p>
        <RecurringForm categories={BOOKS[book]} onAdd={addRecurring} />
        {recurrings.length > 0 && (
          <ul className="mt-4 space-y-3">
            {recurrings.map((r) => (
              <li key={r.id} className="border-b border-line pb-3 text-sm">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-medium">{r.label}</span>
                  <span className={r.kind === "in" ? "text-in" : "text-out"}>
                    {formatCents(r.kind === "in" ? r.cents : -r.cents, { sign: true })}
                  </span>
                </div>
                <p className="text-muted">
                  {r.category} · jour {r.dayOfMonth} · {r.startMonth}
                  {r.endMonth ? ` → ${r.endMonth}` : " (sans fin)"} ·{" "}
                  {r.active ? "actif" : "pausé"}
                </p>
                <div className="mt-2 flex gap-4">
                  <button
                    type="button"
                    className={quietBtn}
                    onClick={() => updateRecurring(r.id, { active: !r.active })}
                  >
                    {r.active ? "Mettre en pause" : "Réactiver"}
                  </button>
                  <button type="button" className={quietBtn} onClick={() => removeRecurring(r.id)}>
                    Supprimer
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

function BudgetForm({
  categories,
  onSave,
}: {
  categories: string[]
  onSave: (category: string, cents: number) => void
}) {
  const id = useId()
  const [category, setCategory] = useState(categories[0] ?? "")
  const [amount, setAmount] = useState("")
  const [error, setError] = useState("")

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const cents = parseCents(amount)
    if (!category) {
      setError("Choisissez un poste.")
      return
    }
    if (cents === null) {
      setError("Indiquez un montant supérieur à zéro.")
      return
    }
    onSave(category, cents)
    setAmount("")
    setError("")
  }

  return (
    <form onSubmit={onSubmit} className="mt-3 flex flex-wrap items-end gap-3">
      <Field id={`${id}-cat`} label="Poste">
        <select
          id={`${id}-cat`}
          className={fieldClass}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </Field>
      <Field id={`${id}-amt`} label="Montant mensuel">
        <input
          id={`${id}-amt`}
          className={fieldClass}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0,00"
          inputMode="decimal"
        />
      </Field>
      <button type="submit" className={primaryBtn}>
        Définir
      </button>
      {error ? <p className="text-sm text-out">{error}</p> : null}
    </form>
  )
}

function RecurringForm({
  categories,
  onAdd,
}: {
  categories: { in: string[]; out: string[] }
  onAdd: (input: {
    label: string
    category: string
    kind: Kind
    cents: number
    dayOfMonth: number
    startMonth: string
    endMonth?: string
  }) => void
}) {
  const id = useId()
  const [kind, setKind] = useState<Kind>("out")
  const [label, setLabel] = useState("")
  const [category, setCategory] = useState(categories.out[0] ?? "")
  const [amount, setAmount] = useState("")
  const [day, setDay] = useState("1")
  const [start, setStart] = useState(() => new Date().toISOString().slice(0, 7))
  const [end, setEnd] = useState("")
  const [hasEnd, setHasEnd] = useState(false)
  const [error, setError] = useState("")

  const opts = kind === "in" ? categories.in : categories.out

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const cents = parseCents(amount)
    const dayNum = Math.min(28, Math.max(1, Number(day) || 1))
    if (!label.trim()) {
      setError("Indiquez un libellé.")
      return
    }
    if (cents === null) {
      setError("Indiquez un montant supérieur à zéro.")
      return
    }
    if (!category || !start) {
      setError("Choisissez un poste et un mois de début.")
      return
    }
    onAdd({
      label: label.trim(),
      category,
      kind,
      cents,
      dayOfMonth: dayNum,
      startMonth: start,
      endMonth: hasEnd && end ? end : undefined,
    })
    setLabel("")
    setAmount("")
    setError("")
  }

  return (
    <form onSubmit={onSubmit} className="mt-4 space-y-3">
      <div className="flex gap-2">
        {(
          [
            ["out", "Sortie"],
            ["in", "Entrée"],
          ] as const
        ).map(([k, text]) => (
          <button
            key={k}
            type="button"
            className={
              kind === k
                ? "min-h-10 rounded-full bg-ink px-4 text-sm text-sheet"
                : "min-h-10 rounded-full border border-line px-4 text-sm"
            }
            onClick={() => {
              setKind(k)
              const next = k === "in" ? categories.in[0] : categories.out[0]
              if (next) setCategory(next)
            }}
          >
            {text}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id={`${id}-label`} label="Libellé">
          <input id={`${id}-label`} className={fieldClass} value={label} onChange={(e) => setLabel(e.target.value)} />
        </Field>
        <Field id={`${id}-cat`} label="Poste">
          <select id={`${id}-cat`} className={fieldClass} value={category} onChange={(e) => setCategory(e.target.value)}>
            {opts.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
        <Field id={`${id}-amt`} label="Montant">
          <input
            id={`${id}-amt`}
            className={fieldClass}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0,00"
            inputMode="decimal"
          />
        </Field>
        <Field id={`${id}-day`} label="Jour du mois">
          <input
            id={`${id}-day`}
            className={fieldClass}
            type="number"
            min={1}
            max={28}
            value={day}
            onChange={(e) => setDay(e.target.value)}
          />
        </Field>
        <Field id={`${id}-start`} label="Mois de début">
          <input id={`${id}-start`} className={fieldClass} type="month" value={start} onChange={(e) => setStart(e.target.value)} />
        </Field>
        <Field id={`${id}-end`} label="Mois de fin (optionnel)">
          <div className="flex items-center gap-2">
            <input
              id={`${id}-end`}
              className={fieldClass}
              type="month"
              value={end}
              disabled={!hasEnd}
              onChange={(e) => setEnd(e.target.value)}
            />
            <label className="flex items-center gap-1 text-sm text-muted">
              <input type="checkbox" checked={hasEnd} onChange={(e) => setHasEnd(e.target.checked)} />
              Limiter
            </label>
          </div>
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className={primaryBtn}>
          Créer l'ordre permanent
        </button>
        {error ? <p className="text-sm text-out">{error}</p> : null}
      </div>
    </form>
  )
}
