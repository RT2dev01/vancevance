import { useEffect, useState } from "react"
import { AppNav } from "@/components/tenue/AppNav"
import { BackupPanel } from "@/components/tenue/BackupPanel"
import { BudgetProgress } from "@/components/tenue/BudgetProgress"
import { BudgetsAndRecurring } from "@/components/tenue/BudgetsAndRecurring"
import { ExportSummary } from "@/components/tenue/ExportSummary"
import { HomeTab } from "@/components/tenue/HomeTab"
import { Ledger } from "@/components/tenue/Ledger"
import { OverviewCharts } from "@/components/tenue/OverviewCharts"
import { Reading } from "@/components/tenue/Reading"
import { quietBtn } from "@/components/tenue/controls"
import { BOOKS } from "@/lib/finance/catalog"
import { capitalize, monthLabel, shiftMonth } from "@/lib/finance/dates"
import { bookDisplayName } from "@/lib/finance/labels"
import { formatCents } from "@/lib/finance/money"
import { analyze } from "@/lib/finance/analyze"
import { useBook } from "@/lib/finance/store"
import type { BookId } from "@/lib/finance/types"
import { useUi } from "@/lib/ui/store"

export function TenueApp() {
  const theme = useUi((s) => s.theme)
  const tab = useUi((s) => s.tab)
  const bookMode = useUi((s) => s.bookMode)
  const book = useBook((s) => s.book)
  const setBook = useBook((s) => s.setBook)

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme)
    document.title = "Tréso"
  }, [theme])

  useEffect(() => {
    if (bookMode === "foyer" && book !== "foyer") setBook("foyer")
    if (bookMode === "atelier" && book !== "atelier") setBook("atelier")
  }, [bookMode, book, setBook])

  return (
    <div className="flex min-h-dvh flex-col bg-paper text-ink">
      <div className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
        {tab !== "accueil" ? <TopBar bookMode={bookMode} /> : null}
        {tab === "accueil" ? <HomeTab /> : null}
        {tab === "livre" ? <LivreTab /> : null}
        {tab === "vue" ? <VueTab /> : null}
        {tab === "regles" ? <ReglesTab /> : null}
        {tab === "export" ? <ExportTab /> : null}
        <p className="mt-8 pb-4 text-center text-xs text-muted print:hidden">
          <a className="underline underline-offset-4" href="/cadre-legal.html">
            Cadre légal
          </a>
        </p>
      </div>
      <AppNav />
    </div>
  )
}

function TopBar({ bookMode }: { bookMode: "foyer" | "atelier" | "both" }) {
  const book = useBook((s) => s.book)
  const month = useBook((s) => s.month)
  const companyName = useBook((s) => s.companyName ?? "")
  const setBook = useBook((s) => s.setBook)
  const setMonth = useBook((s) => s.setMonth)
  const setTab = useUi((s) => s.setTab)

  return (
    <header className="mb-6 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          className="text-xs font-medium uppercase tracking-[0.18em] text-muted"
          onClick={() => setTab("accueil")}
        >
          Tréso
        </button>
        {bookMode === "both" ? (
          <div className="flex rounded-full bg-sheet p-1" role="group" aria-label="Livre">
            {(["foyer", "atelier"] as BookId[]).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={book === id}
                className={
                  book === id
                    ? "min-h-9 rounded-full bg-ink px-4 text-sm text-sheet"
                    : "min-h-9 rounded-full px-4 text-sm text-muted"
                }
                onClick={() => setBook(id)}
              >
                {id === "atelier" && companyName.trim()
                  ? bookDisplayName("atelier", companyName)
                  : BOOKS[id].label}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">{bookDisplayName(book, companyName)}</p>
        )}
      </div>
      <div className="flex items-center justify-between rounded-2xl bg-sheet px-2 py-1 sm:px-4">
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
    </header>
  )
}

function LivreTab() {
  const book = useBook((s) => s.book)
  const month = useBook((s) => s.month)
  const entries = useBook((s) => s.entries)
  const decisions = useBook((s) => s.decisions)
  const analysis = analyze({ entries, book, month, decisions })
  const tone =
    analysis.count === 0
      ? "text-ink"
      : analysis.balanceCents > 0
        ? "text-in"
        : analysis.balanceCents < 0
          ? "text-out"
          : "text-ink"

  return (
    <div className="pb-8">
      <section className="grid gap-3 sm:grid-cols-3">
        <article className="rounded-2xl bg-sheet px-5 py-4">
          <p className="text-xs uppercase tracking-[0.14em] text-muted">Entrées</p>
          <p className="mt-2 font-mono text-xl tabular-nums text-in">{formatCents(analysis.inCents)}</p>
        </article>
        <article className="rounded-2xl bg-sheet px-5 py-4">
          <p className="text-xs uppercase tracking-[0.14em] text-muted">Sorties</p>
          <p className="mt-2 font-mono text-xl tabular-nums text-out">{formatCents(analysis.outCents)}</p>
        </article>
        <article className="rounded-2xl bg-sheet px-5 py-4">
          <p className="text-xs uppercase tracking-[0.14em] text-muted">Solde</p>
          <p className={`mt-2 font-mono text-xl tabular-nums ${tone}`}>
            {formatCents(analysis.balanceCents, { sign: true })}
          </p>
        </article>
      </section>
      <div className="mt-6">
        <Ledger key={`ledger-${book}`} />
      </div>
    </div>
  )
}

function VueTab() {
  const book = useBook((s) => s.book)
  const month = useBook((s) => s.month)
  const entries = useBook((s) => s.entries)
  const decisions = useBook((s) => s.decisions)
  const analysis = analyze({ entries, book, month, decisions })

  return (
    <div className="pb-8">
      <OverviewCharts analysis={analysis} />
      <BudgetProgress analysis={analysis} />
      <p className="mt-5 max-w-prose text-sm leading-relaxed text-muted">
        {analysis.headline} {analysis.support}
        {analysis.comparison ? ` ${analysis.comparison}` : ""}
      </p>
      <Reading key={`reading-${book}`} />
    </div>
  )
}

function ReglesTab() {
  const book = useBook((s) => s.book)
  const generateRecurringEntries = useBook((s) => s.generateRecurringEntries)

  useEffect(() => {
    generateRecurringEntries()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book])

  return (
    <div className="pb-8">
      <BudgetsAndRecurring key={`bar-${book}`} />
    </div>
  )
}

function ExportTab() {
  const book = useBook((s) => s.book)
  const month = useBook((s) => s.month)
  const clearBook = useBook((s) => s.clearBook)
  const entries = useBook((s) => s.entries)
  const [confirmClear, setConfirmClear] = useState(false)
  const hasLines = entries.some((e) => e.book === book)

  return (
    <div className="pb-8">
      <ExportSummary key={`export-${book}-${month}`} />
      <BackupPanel />
      <footer className="mt-10 border-t border-line pt-6">
        <p className="max-w-prose text-sm text-muted">
          {hasLines
            ? "Ces lignes restent dans ce navigateur. Exportez une sauvegarde JSON. Rien n'est envoyé sans action de votre part."
            : "Ce livre est vide. Les lignes restent dans ce navigateur."}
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
  )
}
