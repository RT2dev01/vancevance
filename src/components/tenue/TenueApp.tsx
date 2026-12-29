import { useEffect, useState } from "react"
import { Ledger } from "@/components/tenue/Ledger"
import { Reading } from "@/components/tenue/Reading"
import { primaryBtn, quietBtn } from "@/components/tenue/controls"
import { BOOKS } from "@/lib/finance/catalog"
import { capitalize, monthLabel, shiftMonth } from "@/lib/finance/dates"
import { formatCents } from "@/lib/finance/money"
import { analyze } from "@/lib/finance/analyze"
import { bookOrigin, useBook } from "@/lib/finance/store"
import type { BookId } from "@/lib/finance/types"

export function TenueApp() {
  useEffect(() => {
    void useBook.persist.rehydrate()
  }, [])
  return <Book />
}

function Book() {
  const book = useBook((state) => state.book)
  const month = useBook((state) => state.month)
  const entries = useBook((state) => state.entries)
  const decisions = useBook((state) => state.decisions)
  const bannerOff = useBook((state) => state.bannerOff)
  const setBook = useBook((state) => state.setBook)
  const setMonth = useBook((state) => state.setMonth)
  const clearBook = useBook((state) => state.clearBook)
  const restoreSample = useBook((state) => state.restoreSample)
  const dismissBanner = useBook((state) => state.dismissBanner)

  const [confirmClear, setConfirmClear] = useState(false)
  const [confirmRestore, setConfirmRestore] = useState(false)

  const origin = bookOrigin(entries, book)
  const showBanner = (origin === "sample" || origin === "mixed") && !bannerOff[book]
  const analysis = analyze({ entries, book, month, decisions })

  function chooseBook(next: BookId) {
    setConfirmClear(false)
    setConfirmRestore(false)
    setBook(next)
  }

  const footer =
    origin === "sample"
      ? "Les chiffres de cette page sont l'exemple. Ils restent sur cet appareil."
      : origin === "mixed"
        ? "Une partie de ce livre est encore l'exemple. Rien n'est envoyé."
        : origin === "own"
          ? "Ces chiffres restent sur cet appareil."
          : "Ce livre est vide. Ce que vous ajoutez reste sur cet appareil."

  return (
    <main className="min-h-dvh bg-paper px-4 py-8 text-ink sm:px-8 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <header>
          <h1 className="text-lg font-medium">Tenue des comptes</h1>
          <p className="mt-2 text-muted">{BOOKS[book].blurb}</p>
          <div className="mt-4 flex flex-wrap gap-x-6" role="group" aria-label="Livre">
            {(Object.keys(BOOKS) as BookId[]).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={book === id}
                className={
                  book === id
                    ? "min-h-11 border-b-2 border-ink text-ink"
                    : "min-h-11 border-b-2 border-transparent text-muted"
                }
                onClick={() => chooseBook(id)}
              >
                {BOOKS[id].label}
              </button>
            ))}
          </div>
        </header>

        {showBanner ? (
          <div className="mt-8 max-w-prose">
            <p>{origin === "sample" ? BOOKS[book].sampleNote : "L'exemple est encore dans ce livre, mélangé à vos lignes."}</p>
            {confirmClear ? (
              <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
                <p>Effacer toutes les lignes de ce livre ?</p>
                <button
                  type="button"
                  className={primaryBtn}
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
              <div className="mt-1 flex flex-wrap gap-x-6">
                <button type="button" className={quietBtn} onClick={() => setConfirmClear(true)}>
                  Effacer l'exemple
                </button>
                <button type="button" className={quietBtn} onClick={dismissBanner}>
                  Masquer ce message
                </button>
              </div>
            )}
          </div>
        ) : null}

        <div className="mt-10 flex items-baseline justify-between gap-3">
          <button
            type="button"
            className="min-h-11 shrink-0 text-muted"
            onClick={() => setMonth(shiftMonth(month, -1))}
          >
            {capitalize(monthLabel(shiftMonth(month, -1)).split(" ")[0])}
          </button>
          <p className="min-w-0 text-center text-lg font-medium">{capitalize(monthLabel(month))}</p>
          <button
            type="button"
            className="min-h-11 shrink-0 text-muted"
            onClick={() => setMonth(shiftMonth(month, 1))}
          >
            {capitalize(monthLabel(shiftMonth(month, 1)).split(" ")[0])}
          </button>
        </div>

        <div className="mt-8">
          <p className="text-lg">{analysis.headline}</p>
          {analysis.count > 0 ? (
            <p className="mt-2 font-medium text-hero tabular-nums">{formatCents(Math.abs(analysis.balanceCents))}</p>
          ) : null}
          <p className="mt-4 max-w-prose">{analysis.support}</p>
          {analysis.comparison ? (
            <p className="mt-2 max-w-prose text-muted">{analysis.comparison}</p>
          ) : null}
        </div>

        <Ledger key={`ledger-${book}`} />
        <Reading key={`reading-${book}`} />

        <footer className="mt-16 max-w-prose border-t border-line pt-6">
          <p className="text-sm text-muted">{footer}</p>
          {confirmRestore ? (
            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
              <p>Remplacer ce livre par l'exemple ?</p>
              <button
                type="button"
                className={primaryBtn}
                onClick={() => {
                  restoreSample()
                  setConfirmRestore(false)
                }}
              >
                Remplacer
              </button>
              <button type="button" className={quietBtn} onClick={() => setConfirmRestore(false)}>
                Annuler
              </button>
            </div>
          ) : (
            <button type="button" className={`${quietBtn} mt-2`} onClick={() => setConfirmRestore(true)}>
              Recharger l'exemple
            </button>
          )}
        </footer>
      </div>
    </main>
  )
}
