import { useEffect, useState } from "react"
import { BackupPanel } from "@/components/tenue/BackupPanel"
import { BudgetProgress } from "@/components/tenue/BudgetProgress"
import { BudgetsAndRecurring } from "@/components/tenue/BudgetsAndRecurring"
import { ExportSummary } from "@/components/tenue/ExportSummary"
import { Ledger } from "@/components/tenue/Ledger"
import { OverviewCharts } from "@/components/tenue/OverviewCharts"
import { Reading } from "@/components/tenue/Reading"
import { quietBtn } from "@/components/tenue/controls"
import { BOOKS } from "@/lib/finance/catalog"
import { capitalize, monthLabel, shiftMonth } from "@/lib/finance/dates"
import { formatCents } from "@/lib/finance/money"
import { analyze } from "@/lib/finance/analyze"
import { useBook } from "@/lib/finance/store"
import type { BookId } from "@/lib/finance/types"

export function TenueApp() {
  return <Book />
}

function Book() {
  const book = useBook((state) => state.book)
  const month = useBook((state) => state.month)
  const entries = useBook((state) => state.entries)
  const decisions = useBook((state) => state.decisions)
  const setBook = useBook((state) => state.setBook)
  const setMonth = useBook((state) => state.setMonth)
  const clearBook = useBook((state) => state.clearBook)
  const generateRecurringEntries = useBook((state) => state.generateRecurringEntries)

  const [confirmClear, setConfirmClear] = useState(false)

  useEffect(() => {
    generateRecurringEntries()
    // Intentionnellement dépendant du livre uniquement (pas de la référence de la fonction).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book])

  const analysis = analyze({ entries, book, month, decisions })
  const hasLines = entries.some((entry) => entry.book === book)
  const tone =
    analysis.count === 0
      ? "text-ink"
      : analysis.balanceCents > 0
        ? "text-in"
        : analysis.balanceCents < 0
          ? "text-out"
          : "text-ink"

  function chooseBook(nextBook: BookId) {
    setConfirmClear(false)
    setBook(nextBook)
  }

  return (
    <main className="min-h-dvh bg-paper text-ink">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-12">
        <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">Tenue</p>
            <h1 className="mt-1 text-2xl font-medium tracking-tight sm:text-3xl">Des comptes</h1>
            <p className="mt-2 max-w-md text-sm text-muted">{BOOKS[book].blurb}</p>
          </div>
          <div className="flex rounded-full bg-sheet p-1" role="group" aria-label="Livre">
            {(Object.keys(BOOKS) as BookId[]).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={book === id}
                className={
                  book === id
                    ? "min-h-10 rounded-full bg-ink px-5 text-sm text-sheet"
                    : "min-h-10 rounded-full px-5 text-sm text-muted"
                }
                onClick={() => chooseBook(id)}
              >
                {BOOKS[id].label}
              </button>
            ))}
          </div>
        </header>

        {!hasLines ? (
          <section className="mt-8 rounded-2xl border border-line bg-sheet px-5 py-5">
            <h2 className="text-lg font-medium">Démarrer ce livre</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-muted">
              <li>Ajoutez une première entrée ou sortie dans <strong>Mouvements</strong>.</li>
              <li>Définissez un budget sur un poste (alimentation, loyer, etc.).</li>
              <li>Créez un ordre permanent pour les charges fixes.</li>
              <li>Exportez une sauvegarde JSON régulièrement (section Sauvegarde).</li>
            </ol>
          </section>
        ) : null}

        <div className="mt-8 flex items-center justify-between rounded-2xl bg-sheet px-2 py-1 sm:px-4">
          <button
            type="button"
            className="min-h-11 rounded-full px-3 text-sm text-muted"
            onClick={() => setMonth(shiftMonth(month, -1))}
          >
            {capitalize(monthLabel(shiftMonth(month, -1)).split(" ")[0])}
          </button>
          <p className="min-w-0 text-center text-base font-medium sm:text-lg">
            {capitalize(monthLabel(month))}
          </p>
          <button
            type="button"
            className="min-h-11 rounded-full px-3 text-sm text-muted"
            onClick={() => setMonth(shiftMonth(month, 1))}
          >
            {capitalize(monthLabel(shiftMonth(month, 1)).split(" ")[0])}
          </button>
        </div>

        <section className="mt-6 grid gap-3 sm:grid-cols-3">
          <article className="rounded-2xl bg-sheet px-5 py-4">
            <p className="text-xs uppercase tracking-[0.14em] text-muted">Entrées</p>
            <p className="mt-2 font-mono text-xl tabular-nums text-in">
              {formatCents(analysis.inCents)}
            </p>
          </article>
          <article className="rounded-2xl bg-sheet px-5 py-4">
            <p className="text-xs uppercase tracking-[0.14em] text-muted">Sorties</p>
            <p className="mt-2 font-mono text-xl tabular-nums text-out">
              {formatCents(analysis.outCents)}
            </p>
          </article>
          <article className="rounded-2xl bg-sheet px-5 py-4">
            <p className="text-xs uppercase tracking-[0.14em] text-muted">Solde</p>
            <p className={`mt-2 font-mono text-xl tabular-nums ${tone}`}>
              {formatCents(analysis.balanceCents, { sign: true })}
            </p>
          </article>
        </section>

        <OverviewCharts analysis={analysis} />
        <BudgetProgress analysis={analysis} />

        <p className="mt-5 max-w-prose text-sm leading-relaxed text-muted">
          {analysis.headline} {analysis.support}
          {analysis.comparison ? ` ${analysis.comparison}` : ""}
        </p>

        <Ledger key={`ledger-${book}`} />
        <BudgetsAndRecurring key={`bar-${book}`} />
        <ExportSummary key={`export-${book}-${month}`} />
        <BackupPanel />
        <Reading key={`reading-${book}`} />

        <footer className="mt-16 border-t border-line pt-6">
          <p className="max-w-prose text-sm text-muted">
            {hasLines
              ? "Ces lignes restent dans ce navigateur tant que vous n'avez pas de compte cloud. Exportez une sauvegarde JSON. Rien n'est envoyé sans action de votre part (résumé IA inclus)."
              : "Ce livre est vide. Les lignes que vous ajoutez restent dans ce navigateur."}
          </p>
          {confirmClear ? (
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
              <p>Effacer les lignes de ce livre sur cet appareil ?</p>
              <button
                type="button"
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-5 text-sm text-sheet"
                onClick={() => {
                  clearBook()
                  setConfirmClear(false)
                }}
              >
                Effacer
              </button>
              <button type="button" className={quietBtn} onClick={() => setConfirmClear(false)}>
                Annuler
              </button>
            </div>
          ) : (
            <button type="button" className={`${quietBtn} mt-3`} onClick={() => setConfirmClear(true)}>
              Vider ce livre
            </button>
          )}
        </footer>
      </div>
    </main>
  )
}
