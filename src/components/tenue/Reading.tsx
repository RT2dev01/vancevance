import { useState } from "react"
import { BudgetProgress } from "@/components/tenue/BudgetProgress"
import { analyze } from "@/lib/finance/analyze"
import { inMonth, formatDay } from "@/lib/finance/dates"
import { formatCents, formatPercent } from "@/lib/finance/money"
import { useBook } from "@/lib/finance/store"
import type { Kind } from "@/lib/finance/types"
import { primaryBtn, quietBtn } from "@/components/tenue/controls"

export function Reading() {
  const book = useBook((state) => state.book)
  const month = useBook((state) => state.month)
  const entries = useBook((state) => state.entries)
  const decisions = useBook((state) => state.decisions)
  const retain = useBook((state) => state.retain)
  const forget = useBook((state) => state.forget)
  const [openId, setOpenId] = useState<string | null>(null)

  const analysis = analyze({ entries, book, month, decisions })
  const monthDecisions = decisions.filter(
    (decision) => decision.book === book && decision.month === month,
  )

  return (
    <section className="mt-10 rounded-2xl bg-sheet px-4 py-5 sm:px-6">
      <h2 className="text-xl font-medium tracking-tight">Lecture</h2>
      <p className="mt-3 max-w-prose text-muted">
        Les propositions comparent ce mois au précédent, sur toutes les lignes du livre actif.
        Un filtre dans la liste ne change pas ces totaux.
      </p>

      {analysis.count === 0 ? (
        <p className="mt-6 max-w-prose">Rien à comparer tant que le mois est vide.</p>
      ) : (
        <>
          <BudgetProgress analysis={analysis} />
          <Postes
            title="Entrées"
            totalLabel="Total des entrées"
            kind="in"
            analysis={analysis}
            monthDecisions={monthDecisions}
          />
          <Postes
            title="Sorties"
            totalLabel="Total des sorties"
            kind="out"
            analysis={analysis}
            monthDecisions={monthDecisions}
          />
          <p className="mt-4 flex items-baseline justify-between gap-4 font-medium">
            <span>Solde</span>
            <span className="font-mono tabular-nums">
              {formatCents(analysis.balanceCents, { sign: true })}
            </span>
          </p>
          <p className="mt-1 text-sm text-muted">Total des entrées moins total des sorties.</p>

          {analysis.proposals.length === 0 ? (
            <p className="mt-12 max-w-prose">
              Aucune hausse ni baisse ne ressort des règles de ce mois. Les totaux ci-dessus
              restent la lecture.
            </p>
          ) : (
            <ol className="mt-12 space-y-12">
              {analysis.proposals.map((proposal) => {
                const open = openId === proposal.id
                return (
                  <li key={proposal.id}>
                    <h3 className="text-2xl font-medium tracking-tight leading-snug">
                      {proposal.heading}
                    </h3>
                    <p className="mt-3 max-w-prose leading-relaxed">{proposal.detail}</p>
                    <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted">
                      {proposal.method}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
                      {proposal.evidence.length > 0 ? (
                        <button
                          type="button"
                          className={quietBtn}
                          aria-expanded={open}
                          onClick={() => setOpenId(open ? null : proposal.id)}
                        >
                          {open
                            ? "Masquer les lignes"
                            : `Montrer les lignes (${proposal.evidence.length})`}
                        </button>
                      ) : null}
                      {proposal.targetCents != null && proposal.category && proposal.direction ? (
                        proposal.retained ? (
                          <button
                            type="button"
                            className={quietBtn}
                            onClick={() => forget(proposal.category!, proposal.direction!)}
                          >
                            Retirer la cible
                          </button>
                        ) : (
                          <button
                            type="button"
                            className={primaryBtn}
                            onClick={() =>
                              retain({
                                category: proposal.category!,
                                direction: proposal.direction!,
                                targetCents: proposal.targetCents!,
                              })
                            }
                          >
                            Retenir la cible
                          </button>
                        )
                      ) : null}
                    </div>
                    {open ? (
                      <ul className="mt-4 max-w-prose">
                        {proposal.evidence.map((line) => (
                          <li
                            key={line.id}
                            className="flex items-baseline justify-between gap-4 border-b border-line py-2"
                          >
                            <span className="min-w-0">
                              <span className="block text-sm text-muted">{formatDay(line.date)}</span>
                              <span className="break-words">{line.label}</span>
                            </span>
                            <span
                              className={
                                line.kind === "in"
                                  ? "shrink-0 font-mono text-sm tabular-nums text-in"
                                  : "shrink-0 font-mono text-sm tabular-nums text-out"
                              }
                            >
                              {formatCents(line.kind === "in" ? line.cents : -line.cents, {
                                sign: true,
                              })}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                )
              })}
            </ol>
          )}
        </>
      )}

      <p className="mt-16 max-w-prose text-sm leading-relaxed text-muted">
        Les totaux du mois additionnent toutes les lignes de ce livre, même si un filtre en cache
        une partie. Une baisse est proposée pour un poste compressible qui a pris au moins 80 CHF
        et 18 % depuis le mois précédent. Le loyer, les salaires, les assurances et les charges
        sociales ne sont pas des cibles. Une hausse n'est proposée que si le solde peut l'absorber.
        Les repères, 10 % d'épargne, 30 % du solde en réserve, sont ceux de l'outil, pas une
        obligation.
      </p>
    </section>
  )
}

function Postes({
  title,
  totalLabel,
  kind,
  analysis,
  monthDecisions,
}: {
  title: string
  totalLabel: string
  kind: Kind
  analysis: ReturnType<typeof analyze>
  monthDecisions: { category: string; targetCents: number; direction: "up" | "down" }[]
}) {
  const rows = analysis.postes.filter((poste) => poste.kind === kind)
  const total = kind === "in" ? analysis.inCents : analysis.outCents
  const prevName = inMonth(analysis.prevMonth, analysis.month)

  return (
    <div className="mt-8">
      <h3 className="text-lg font-medium">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-2 text-muted">Aucune {kind === "in" ? "entrée" : "sortie"}.</p>
      ) : (
        <ul className="mt-2">
          {rows.map((poste) => {
            const notes = monthDecisions.filter((decision) => decision.category === poste.category)
            return (
              <li
                key={poste.category}
                className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-b border-line py-3"
              >
                <p className="font-medium">{poste.category}</p>
                <p className="text-right font-mono tabular-nums">{formatCents(poste.cents)}</p>
                <p className="text-sm text-muted">
                  {poste.prevCents > 0
                    ? `${formatCents(poste.prevCents)} en ${prevName}`
                    : `Rien en ${prevName}`}
                  {notes.map((note) => (
                    <span key={note.direction}>
                      {" "}
                      Cible retenue: {formatCents(note.targetCents)}.
                    </span>
                  ))}
                </p>
                <p className="text-right font-mono text-sm tabular-nums text-muted">
                  {formatPercent(poste.share)}
                </p>
              </li>
            )
          })}
          <li className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 py-3 font-medium">
            <p>{totalLabel}</p>
            <p className="text-right font-mono tabular-nums">{formatCents(total)}</p>
          </li>
        </ul>
      )}
    </div>
  )
}
