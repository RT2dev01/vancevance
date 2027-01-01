import { useState } from "react"
import { BOOKS } from "@/lib/finance/catalog"
import { capitalize, monthLabel } from "@/lib/finance/dates"
import { bookDisplayName } from "@/lib/finance/labels"
import { formatCents } from "@/lib/finance/money"
import { analyze } from "@/lib/finance/analyze"
import { useBook } from "@/lib/finance/store"
import type { BookId } from "@/lib/finance/types"
import { BOOK_MODES, THEMES, type BookMode } from "@/lib/ui/theme"
import { useUi } from "@/lib/ui/store"
import { fieldClass, primaryBtn, quietBtn } from "@/components/tenue/controls"

export function HomeTab() {
  const book = useBook((s) => s.book)
  const month = useBook((s) => s.month)
  const entries = useBook((s) => s.entries)
  const decisions = useBook((s) => s.decisions)
  const companyName = useBook((s) => s.companyName ?? "")
  const setBook = useBook((s) => s.setBook)
  const setCompanyName = useBook((s) => s.setCompanyName)

  const bookMode = useUi((s) => s.bookMode)
  const setBookMode = useUi((s) => s.setBookMode)
  const theme = useUi((s) => s.theme)
  const setTheme = useUi((s) => s.setTheme)
  const setTab = useUi((s) => s.setTab)

  const [editBooks, setEditBooks] = useState(false)

  const analysis = analyze({ entries, book, month, decisions })
  const hasLines = entries.some((e) => e.book === book)
  const modeMeta = BOOK_MODES.find((m) => m.id === bookMode)
  const showCompany = book === "atelier" || bookMode === "atelier" || bookMode === "both"

  function applyBookMode(mode: BookMode) {
    setBookMode(mode)
    if (mode === "foyer") setBook("foyer")
    if (mode === "atelier") setBook("atelier")
    setEditBooks(false)
  }

  function pickBook(id: BookId) {
    setBook(id)
  }

  return (
    <div className="pb-8">
      <header className="pt-6 text-center sm:pt-10">
        <div className="tenue-mark" aria-hidden>
          <span className="tenue-mark-ring" />
          <span className="tenue-mark-arc" />
          <span className="tenue-mark-arc-soft" />
          <span className="tenue-mark-core" />
        </div>
        <h1 className="mt-6 text-hero font-medium tracking-tight text-ink">Cockpit</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted">
          Des comptes clairs. Rien n&apos;est envoyé sans vous.
        </p>
      </header>

      <section className="mt-10">
        {!editBooks ? (
          <div className="flex flex-col items-center gap-1">
            <p className="text-sm text-muted">
              {modeMeta?.label ?? "Livres"}
              {bookMode === "both" ? (
                <>
                  {" "}· {bookDisplayName(book, companyName)}
                </>
              ) : bookMode === "atelier" ? (
                <>
                  {" "}· {bookDisplayName("atelier", companyName)}
                </>
              ) : null}
            </p>
            <button
              type="button"
              className="text-xs text-muted underline decoration-line underline-offset-4"
              onClick={() => setEditBooks(true)}
            >
              Modifier les livres
            </button>
          </div>
        ) : (
          <div className="rounded-2xl border border-line bg-sheet px-4 py-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-medium text-ink">Quels livres utiliser ?</h2>
              <button
                type="button"
                className="text-xs text-muted underline decoration-line underline-offset-4"
                onClick={() => setEditBooks(false)}
              >
                Fermer
              </button>
            </div>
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
                        ? "rounded-xl bg-ink px-3 py-3 text-left text-sheet"
                        : "rounded-xl border border-line bg-paper px-3 py-3 text-left"
                    }
                    onClick={() => applyBookMode(m.id)}
                  >
                    <span className="block text-sm font-medium">{m.label}</span>
                    <span
                      className={
                        active ? "mt-0.5 block text-xs opacity-80" : "mt-0.5 block text-xs text-muted"
                      }
                    >
                      {m.description}
                    </span>
                  </button>
                )
              })}
            </div>
            {bookMode === "both" ? (
              <div className="mt-4 flex justify-center">
                <div className="flex rounded-full bg-paper p-1" role="group" aria-label="Livre actif">
                  {(["foyer", "atelier"] as BookId[]).map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={book === id}
                      className={
                        book === id
                          ? "min-h-10 rounded-full bg-ink px-5 text-sm text-sheet"
                          : "min-h-10 rounded-full px-5 text-sm text-muted"
                      }
                      onClick={() => pickBook(id)}
                    >
                      {BOOKS[id].label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </section>

      {!editBooks && bookMode === "both" ? (
        <div className="mt-4 flex justify-center">
          <div className="flex rounded-full bg-sheet p-1" role="group" aria-label="Livre actif">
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
                onClick={() => pickBook(id)}
              >
                {BOOKS[id].label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {showCompany && (book === "atelier" || bookMode === "atelier") ? (
        <section className="mx-auto mt-8 max-w-md">
          <label htmlFor="company-name" className="mb-1 block text-center text-sm text-muted">
            Nom de l&apos;entreprise
          </label>
          <input
            id="company-name"
            className={fieldClass}
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="ex. Atelier Dupont Sàrl"
            autoComplete="organization"
          />
          <p className="mt-1 text-center text-xs text-muted">
            Affiché sur les exports PDF, CSV et Excel.
          </p>
        </section>
      ) : null}

      {/* Champ aussi visible en mode both quand livre entreprise actif */}
      {showCompany && bookMode === "both" && book === "atelier" ? null : null}
      {bookMode === "both" && book === "atelier" ? (
        <section className="mx-auto mt-6 max-w-md">
          <label htmlFor="company-name-both" className="mb-1 block text-center text-sm text-muted">
            Nom de l&apos;entreprise
          </label>
          <input
            id="company-name-both"
            className={fieldClass}
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="ex. Atelier Dupont Sàrl"
            autoComplete="organization"
          />
          <p className="mt-1 text-center text-xs text-muted">
            Affiché sur les exports PDF, CSV et Excel.
          </p>
        </section>
      ) : null}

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
