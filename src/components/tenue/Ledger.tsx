import { useEffect, useId, useState, type FormEvent } from "react"
import { BOOKS, categoriesFor } from "@/lib/finance/catalog"
import { defaultDate, formatDay, isIsoDate, shiftMonth } from "@/lib/finance/dates"
import { centsToInput, formatCents, parseCents } from "@/lib/finance/money"
import { useBook } from "@/lib/finance/store"
import type { Entry, Kind } from "@/lib/finance/types"
import { Field, fieldClass, primaryBtn, quietBtn } from "@/components/tenue/controls"

function norm(label: string): string {
  return label.trim().toLowerCase().replace(/\s+/g, " ")
}

function totals(rows: Entry[]) {
  let inn = 0
  let out = 0
  for (const row of rows) {
    if (row.kind === "in") inn += row.cents
    else out += row.cents
  }
  return { inn, out, net: inn - out }
}

export function Ledger() {
  const book = useBook((state) => state.book)
  const month = useBook((state) => state.month)
  const entries = useBook((state) => state.entries)
  const addEntry = useBook((state) => state.addEntry)
  const updateEntry = useBook((state) => state.updateEntry)
  const removeEntry = useBook((state) => state.removeEntry)
  const notice = useBook((state) => state.notice)

  const [kindFilter, setKindFilter] = useState<"all" | Kind>("all")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [query, setQuery] = useState("")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [justAdded, setJustAdded] = useState<string | null>(null)

  useEffect(() => {
    setEditingId(null)
  }, [month])

  const monthEntries = entries
    .filter((entry) => entry.book === book && entry.date.startsWith(month))
    .sort((a, b) => b.date.localeCompare(a.date) || a.label.localeCompare(b.label, "fr"))

  const prevLabels = new Set(
    entries
      .filter((entry) => entry.book === book && entry.date.startsWith(shiftMonth(month, -1)))
      .map((entry) => norm(entry.label)),
  )

  const needle = query.trim().toLowerCase()
  const visible = monthEntries.filter((entry) => {
    if (kindFilter !== "all" && entry.kind !== kindFilter) return false
    if (categoryFilter !== "all" && entry.category !== categoryFilter) return false
    if (needle && !entry.label.toLowerCase().includes(needle)) return false
    return true
  })

  const monthTotals = totals(monthEntries)
  const visibleTotals = totals(visible)
  const filtering = kindFilter !== "all" || categoryFilter !== "all" || needle.length > 0

  const known = new Set<string>([...BOOKS[book].in, ...BOOKS[book].out])
  for (const entry of monthEntries) known.add(entry.category)

  return (
    <section className="mt-10 rounded-2xl bg-sheet px-4 py-5 sm:px-6">
      <h2 className="text-xl font-medium tracking-tight">Mouvements</h2>
      <p role="status" aria-live="polite" className="mt-3 min-h-6 text-sm text-muted">
        {notice}
      </p>
      <EntryForm
        onAdd={(draft) => {
          const id = addEntry(draft)
          setJustAdded(id)
        }}
      />

      <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
        <div>
          <p id="sens-filtre" className="mb-1 text-sm text-muted">
            Sens
          </p>
          <div className="flex flex-wrap gap-x-4" role="group" aria-labelledby="sens-filtre">
            {(
              [
                ["all", "Tout"],
                ["in", "Entrées"],
                ["out", "Sorties"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={kindFilter === value}
                className={
                  kindFilter === value
                    ? "min-h-11 border-b-2 border-ink text-ink"
                    : "min-h-11 border-b-2 border-transparent text-muted"
                }
                onClick={() => setKindFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="min-w-0 sm:w-56">
          <label htmlFor="poste-filtre" className="mb-1 block text-sm text-muted">
            Poste
          </label>
          <select
            id="poste-filtre"
            className={fieldClass}
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
          >
            <option value="all">Tous les postes</option>
            <optgroup label="Entrées">
              {BOOKS[book].in.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </optgroup>
            <optgroup label="Sorties">
              {BOOKS[book].out.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </optgroup>
            {[...known]
              .filter(
                (category) =>
                  !BOOKS[book].in.includes(category) && !BOOKS[book].out.includes(category),
              )
              .map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
          </select>
        </div>
        <div className="min-w-0 sm:flex-1">
          <label htmlFor="libelle-filtre" className="mb-1 block text-sm text-muted">
            Libellé contient
          </label>
          <input
            id="libelle-filtre"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className={fieldClass}
          />
        </div>
      </div>

      <p className="mt-6 max-w-prose text-sm text-muted">
        {monthEntries.length === 0
          ? "Aucune ligne ce mois-ci."
          : filtering
            ? `${visible.length} ligne${visible.length > 1 ? "s" : ""} visible${visible.length > 1 ? "s" : ""}. Entrées ${formatCents(visibleTotals.inn)}, sorties ${formatCents(visibleTotals.out)}, solde ${formatCents(visibleTotals.net, { sign: true })}. Le mois entier reste ${formatCents(monthTotals.net, { sign: true })}.`
            : `${visible.length} ligne${visible.length > 1 ? "s" : ""}. Leur solde est le solde du mois: ${formatCents(visibleTotals.net, { sign: true })}.`}
      </p>

      {monthEntries.length > 0 && visible.length === 0 ? (
        <p className="mt-6">Aucune ligne ne correspond à ce filtre.</p>
      ) : (
        <ul className="mt-2">
          {visible.map((entry) => (
            <li
              key={entry.id}
              className={entry.id === justAdded ? "row-in border-b border-line py-4" : "border-b border-line py-4"}
            >
              {editingId === entry.id ? (
                <EditRow
                  entry={entry}
                  onCancel={() => setEditingId(null)}
                  onSave={(draft) => {
                    updateEntry(entry.id, draft)
                    setEditingId(null)
                  }}
                  onDelete={() => {
                    removeEntry(entry.id)
                    setEditingId(null)
                  }}
                />
              ) : (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm text-muted">{formatDay(entry.date)}</p>
                    <p className="break-words font-medium">{entry.label}</p>
                    <p className="text-sm text-muted">{entry.category}</p>
                    {prevLabels.has(norm(entry.label)) ? (
                      <p className="text-sm text-muted">Déjà présente le mois précédent.</p>
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                    <p
                      className={
                        entry.kind === "in"
                          ? "font-mono text-base tabular-nums text-in"
                          : "font-mono text-base tabular-nums text-out"
                      }
                    >
                      <span className="sr-only">{entry.kind === "in" ? "Entrée" : "Sortie"}</span>
                      {formatCents(entry.kind === "in" ? entry.cents : -entry.cents, { sign: true })}
                    </p>
                    <button type="button" className={quietBtn} onClick={() => setEditingId(entry.id)}>
                      Modifier
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function EntryForm({ onAdd }: { onAdd: (draft: Omit<Entry, "id" | "book">) => void }) {
  const book = useBook((state) => state.book)
  const month = useBook((state) => state.month)
  const base = useId()
  const [kind, setKind] = useState<Kind>("out")
  const [date, setDate] = useState(() => defaultDate(month))
  const [label, setLabel] = useState("")
  const [category, setCategory] = useState(() => categoriesFor(book, "out")[0])
  const [amount, setAmount] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    setDate((current) => (current.startsWith(month) ? current : defaultDate(month)))
  }, [month])

  function chooseKind(next: Kind) {
    setKind(next)
    const options = categoriesFor(book, next)
    if (!options.includes(category)) setCategory(options[0])
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!label.trim()) {
      setError("Indiquez un libellé.")
      return
    }
    if (!isIsoDate(date)) {
      setError("Indiquez une date valide.")
      return
    }
    const cents = parseCents(amount)
    if (cents === null) {
      setError("Indiquez un montant supérieur à zéro.")
      return
    }
    onAdd({ date, label: label.trim(), category, kind, cents })
    setLabel("")
    setAmount("")
    setError("")
  }

  const options = categoriesFor(book, kind)

  return (
    <form onSubmit={onSubmit} className="mt-4" autoComplete="off">
      <fieldset>
        <legend className="mb-1 text-sm text-muted">Sens</legend>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["out", "Sortie"],
              ["in", "Entrée"],
            ] as const
          ).map(([value, text]) => (
            <button
              key={value}
              type="button"
              aria-pressed={kind === value}
              className={
                kind === value
                  ? "min-h-11 min-w-28 rounded-full bg-ink px-4 text-sm text-sheet"
                  : "min-h-11 min-w-28 rounded-full border border-line bg-paper px-4 text-sm text-ink"
              }
              onClick={() => chooseKind(value)}
            >
              {text}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field id={`${base}-date`} label="Date">
          <input
            id={`${base}-date`}
            type="date"
            required
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className={fieldClass}
          />
        </Field>
        <Field id={`${base}-amount`} label="Montant">
          <input
            id={`${base}-amount`}
            inputMode="decimal"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className={fieldClass}
            placeholder="0,00"
          />
        </Field>
        <Field id={`${base}-label`} label="Libellé">
          <input
            id={`${base}-label`}
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            className={fieldClass}
          />
        </Field>
        <Field id={`${base}-category`} label="Poste">
          <select
            id={`${base}-category`}
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className={fieldClass}
          >
            {options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button type="submit" className={primaryBtn}>
          Ajouter la ligne
        </button>
        {error ? (
          <p role="alert" className="text-out">
            {error}
          </p>
        ) : null}
      </div>
    </form>
  )
}

function EditRow({
  entry,
  onSave,
  onCancel,
  onDelete,
}: {
  entry: Entry
  onSave: (draft: Omit<Entry, "id" | "book">) => void
  onCancel: () => void
  onDelete: () => void
}) {
  const book = useBook((state) => state.book)
  const base = useId()
  const [kind, setKind] = useState<Kind>(entry.kind)
  const [date, setDate] = useState(entry.date)
  const [label, setLabel] = useState(entry.label)
  const [category, setCategory] = useState(entry.category)
  const [amount, setAmount] = useState(centsToInput(entry.cents))
  const [error, setError] = useState("")
  const [confirmDelete, setConfirmDelete] = useState(false)

  function chooseKind(next: Kind) {
    setKind(next)
    const options = categoriesFor(book, next)
    if (!options.includes(category)) setCategory(options[0])
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!label.trim()) {
      setError("Indiquez un libellé.")
      return
    }
    if (!isIsoDate(date)) {
      setError("Indiquez une date valide.")
      return
    }
    const cents = parseCents(amount)
    if (cents === null) {
      setError("Indiquez un montant supérieur à zéro.")
      return
    }
    onSave({ date, label: label.trim(), category, kind, cents })
  }

  const options = categoriesFor(book, kind)
  const categoryOptions = options.includes(category) ? options : [category, ...options]

  return (
    <form onSubmit={onSubmit} autoComplete="off">
      <div className="grid gap-4 sm:grid-cols-2">
        <fieldset className="sm:col-span-2">
          <legend className="mb-1 text-sm text-muted">Sens</legend>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["out", "Sortie"],
                ["in", "Entrée"],
              ] as const
            ).map(([value, text]) => (
              <button
                key={value}
                type="button"
                aria-pressed={kind === value}
                className={
                  kind === value
                    ? "min-h-11 min-w-28 bg-ink px-4 text-sheet"
                    : "min-h-11 min-w-28 border border-line bg-sheet px-4 text-ink"
                }
                onClick={() => chooseKind(value)}
              >
                {text}
              </button>
            ))}
          </div>
        </fieldset>
        <Field id={`${base}-date`} label="Date">
          <input
            id={`${base}-date`}
            type="date"
            required
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className={fieldClass}
          />
        </Field>
        <Field id={`${base}-amount`} label="Montant">
          <input
            id={`${base}-amount`}
            inputMode="decimal"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className={fieldClass}
          />
        </Field>
        <Field id={`${base}-label`} label="Libellé">
          <input
            id={`${base}-label`}
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            className={fieldClass}
          />
        </Field>
        <Field id={`${base}-category`} label="Poste">
          <select
            id={`${base}-category`}
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className={fieldClass}
          >
            {categoryOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {error ? (
        <p role="alert" className="mt-3 text-out">
          {error}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
        <button type="submit" className={primaryBtn}>
          Enregistrer
        </button>
        <button type="button" className={quietBtn} onClick={onCancel}>
          Annuler
        </button>
        {confirmDelete ? (
          <button type="button" className={quietBtn} onClick={onDelete}>
            Supprimer définitivement
          </button>
        ) : (
          <button type="button" className={quietBtn} onClick={() => setConfirmDelete(true)}>
            Supprimer
          </button>
        )}
      </div>
    </form>
  )
}
