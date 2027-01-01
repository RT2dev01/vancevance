import { BOOKS } from "@/lib/finance/catalog"
import { capitalize, monthLabel } from "@/lib/finance/dates"
import { formatCents } from "@/lib/finance/money"
import { analyze } from "@/lib/finance/analyze"
import { useBook } from "@/lib/finance/store"
import type { BookId } from "@/lib/finance/types"
import { BOOK_MODES, THEMES, type BookMode } from "@/lib/ui/theme"
import { useUi } from "@/lib/ui/store"
import { primaryBtn, quietBtn } from "@/components/tenue/controls"

export function HomeTab() {
  const book = useBook((s) => s.book)
  const month = useBook((s) => s.month)
  const entries = useBook((s) => s.entries)
  const decisions = useBook((s) => s.decisions)
  const setBook = useBook((s) => s.setBook)

  const bookMode = useUi((s) => s.bookMode)
  const setBookMode = useUi((s) => s.setBookMode)
  const theme = useUi((s) => s.theme)
  const setTheme = useUi((s) => s.setTheme)
  const setTab = useUi((s) => s.setTab)

  const analysis = analyze({ entries, book, month, decisions })
  const hasLines = entries.some((e) => e.book === book)

  function applyBookMode(mode: BookMode) {
    setBookMode(mode)
    if (mode === "foyer") setBook("foyer")
    if (mode === "atelier") setBook("atelier")
  }

  function pickBook(id: BookId) {
    setBook(id)
  }

  return (
    <div className="pb-8">
      <header className="pt-4 text-center sm:pt-8">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">Tenue</p>
        <h1 className="mt-3 text-hero font-medium text-ink">Tenue</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-muted">
          Des comptes clairs. Rien n&apos;est envoyé sans vous.
        </p>
      </header>

      <div className="mx-auto mt-10 flex justify-center" aria-hidden>
        <div className="tenue-shape" />
      </div>

      <section className="mt-10">
        <h2 className="text-center text-sm font-medium text-muted">Quels livres utiliser ?</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {BOOK_MODES.map((m) => {
            const active = bookMode === m.id
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={active}
                className={
                  active
                    ? "rounded-2xl bg-ink px-4 py-4 text-left text-sheet"
                    : "rounded-2xl border border-line bg-sheet px-4 py-4 text-left"
                }
                onClick={() => applyBookMode(m.id)}
              >
                <span className="block text-sm font-medium">{m.label}</span>
                <span
                  className={
                    active ? "mt-1 block text-xs opacity-80" : "mt-1 block text-xs text-muted"
                  }
                >
                  {m.description}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {bookMode === "both" ? (
        <section className="mt-8">
          <h2 className="text-center text-sm font-medium text-muted">Livre actif</h2>
          <div className="mt-3 flex justify-center">
            <div className="flex rounded-full bg-sheet p-1" role="group" aria-label="Livre actif">
              {(["foyer", "atelier"] as BookId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={book === id}
                  className={
                    book === id
                      ? "min-h-11 rounded-full bg-ink px-6 text-sm text-sheet"
                      : "min-h-11 rounded-full px-6 text-sm text-muted"
                  }
                  onClick={() => pickBook(id)}
                >
                  {BOOKS[id].label}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-2 text-center text-xs text-muted">{BOOKS[book].blurb}</p>
        </section>
      ) : (
        <p className="mt-6 text-center text-sm text-muted">
          Livre actif : <strong className="text-ink">{BOOKS[book].label}</strong> — {BOOKS[book].blurb}
        </p>
      )}

      <section className="mt-10 rounded-2xl bg-sheet px-5 py-5">
        <p className="text-center text-sm text-muted">{capitalize(monthLabel(month))}</p>
        <div className="mt-4 grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="text-xs uppercase tracking-[0.12em] text-muted">Entrées</p>
            <p className="mt-1 font-mono text-sm tabular-nums text-in sm:text-base">
              {formatCents(analysis.inCents)}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.12em] text-muted">Sorties</p>
            <p className="mt-1 font-mono text-sm tabular-nums text-out sm:text-base">
              {formatCents(analysis.outCents)}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.12em] text-muted">Solde</p>
            <p className="mt-1 font-mono text-sm tabular-nums text-ink sm:text-base">
              {formatCents(analysis.balanceCents, { sign: true })}
            </p>
          </div>
        </div>
        {!hasLines ? (
          <p className="mt-4 text-center text-sm text-muted">
            Ce livre est encore vide. Ajoutez une première ligne.
          </p>
        ) : null}
      </section>

      <div className="mt-8 flex flex-col items-center gap-3">
        <button type="button" className={primaryBtn} onClick={() => setTab("livre")}>
          Ajouter un mouvement
        </button>
        <button type="button" className={quietBtn} onClick={() => setTab("vue")}>
          Voir le mois
        </button>
      </div>

      <section className="mt-14">
        <h2 className="text-center text-sm font-medium text-muted">Thème</h2>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {THEMES.map((t) => {
            const active = theme === t.id
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={active}
                title={t.blurb}
                className={
                  active
                    ? "min-h-10 rounded-full bg-ink px-4 text-sm text-sheet"
                    : "min-h-10 rounded-full border border-line bg-sheet px-4 text-sm text-muted"
                }
                onClick={() => setTheme(t.id)}
              >
                {t.label}
              </button>
            )
          })}
        </div>
        <p className="mt-2 text-center text-xs text-muted">
          {THEMES.find((t) => t.id === theme)?.blurb}
        </p>
      </section>
    </div>
  )
}
