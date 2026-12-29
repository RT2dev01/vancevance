import { DISCRETIONARY, EXPECTED_CATEGORIES, withArticle } from "./catalog.ts"
import { inMonth } from "./dates.ts"
import { floorToStep, formatCents, formatPercent } from "./money.ts"
import type {
  Analysis,
  BookId,
  Decision,
  Entry,
  Evidence,
  Kind,
  Poste,
  Proposal,
} from "./types.ts"

const MIN_DELTA = 8000
const MIN_GROWTH = 0.18
const SMALL_LINE = 8000

function monthOf(date: string): string {
  return date.slice(0, 7)
}

function norm(label: string): string {
  return label.trim().toLowerCase().replace(/\s+/g, " ")
}

function sum(entries: Entry[], kind?: Kind): number {
  return entries.reduce((total, entry) => {
    if (kind && entry.kind !== kind) return total
    return total + entry.cents
  }, 0)
}

function byCategory(entries: Entry[], kind: Kind): Map<string, number> {
  const map = new Map<string, number>()
  for (const entry of entries) {
    if (entry.kind !== kind) continue
    map.set(entry.category, (map.get(entry.category) ?? 0) + entry.cents)
  }
  return map
}

function evidenceOf(entries: Entry[]): Evidence[] {
  return entries
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || a.label.localeCompare(b.label, "fr"))
    .map((entry) => ({
      id: entry.id,
      date: entry.date,
      label: entry.label,
      cents: entry.cents,
      kind: entry.kind,
    }))
}

function findDecision(
  decisions: Decision[],
  book: BookId,
  month: string,
  category: string,
  direction: "up" | "down",
): Decision | undefined {
  return decisions.find(
    (decision) =>
      decision.book === book &&
      decision.month === month &&
      decision.category === category &&
      decision.direction === direction,
  )
}

function agrees(category: string): "fait" | "font" {
  return withArticle(category).startsWith("les ") ? "font" : "fait"
}

function retentionSentence(
  decision: Decision | undefined,
  actualCents: number,
  virtual = false,
): string {
  if (!decision) return ""
  const target = formatCents(decision.targetCents)
  if (virtual) {
    return `Cible retenue: ${target}. Aucune ligne n'a été créée pour ça.`
  }
  const gap = actualCents - decision.targetCents
  if (decision.direction === "down") {
    if (gap > 0) {
      return `Cible retenue: ${target}. Le poste en est à ${formatCents(actualCents)}, soit ${formatCents(gap)} au-dessus.`
    }
    return `Cible retenue: ${target}. Le poste en est à ${formatCents(actualCents)}: la cible est tenue.`
  }
  if (gap < 0) {
    return `Cible retenue: ${target}. Le poste en est à ${formatCents(actualCents)}, il manque ${formatCents(-gap)}.`
  }
  return `Cible retenue: ${target}. Le poste en est à ${formatCents(actualCents)}: la cible est tenue.`
}

export function analyze(input: {
  entries: Entry[]
  book: BookId
  month: string
  decisions: Decision[]
}): Analysis {
  const { book, month, decisions } = input
  const prevMonth = shiftPrev(month)
  const mine = input.entries.filter((entry) => entry.book === book)
  const current = mine.filter((entry) => monthOf(entry.date) === month)
  const previous = mine.filter((entry) => monthOf(entry.date) === prevMonth)

  const inCents = sum(current, "in")
  const outCents = sum(current, "out")
  const balanceCents = inCents - outCents
  const prevIn = sum(previous, "in")
  const prevOut = sum(previous, "out")
  const prevBalance = prevIn - prevOut

  const outNow = byCategory(current, "out")
  const outPrev = byCategory(previous, "out")
  const inNow = byCategory(current, "in")
  const inPrev = byCategory(previous, "in")

  const postes: Poste[] = []
  for (const [category, cents] of outNow) {
    postes.push({
      category,
      kind: "out",
      cents,
      prevCents: outPrev.get(category) ?? 0,
      share: outCents > 0 ? cents / outCents : 0,
    })
  }
  for (const [category, cents] of inNow) {
    postes.push({
      category,
      kind: "in",
      cents,
      prevCents: inPrev.get(category) ?? 0,
      share: inCents > 0 ? cents / inCents : 0,
    })
  }
  postes.sort((a, b) => b.cents - a.cents || a.category.localeCompare(b.category, "fr"))

  const narrative = narrate({
    count: current.length,
    month,
    prevMonth,
    inCents,
    outCents,
    balanceCents,
    prevIn,
    prevBalance,
    previousCount: previous.length,
  })

  const proposals =
    current.length === 0
      ? []
      : buildProposals({
          book,
          month,
          prevMonth,
          current,
          previous,
          decisions,
          inCents,
          outCents,
          balanceCents,
          prevIn,
          outNow,
          outPrev,
        })

  return {
    month,
    prevMonth,
    count: current.length,
    inCents,
    outCents,
    balanceCents,
    ...narrative,
    postes,
    proposals,
  }
}

function shiftPrev(month: string): string {
  const [year, monthIndex] = month.split("-").map(Number)
  const date = new Date(Date.UTC(year, monthIndex - 2, 1))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`
}

function narrate(input: {
  count: number
  month: string
  prevMonth: string
  inCents: number
  outCents: number
  balanceCents: number
  prevIn: number
  prevBalance: number
  previousCount: number
}): { headline: string; support: string; comparison: string } {
  if (input.count === 0) {
    return {
      headline: "Mois vide",
      support: "Ajoutez une entrée ou une sortie pour obtenir une lecture.",
      comparison: "",
    }
  }

  const prevName = inMonth(input.prevMonth, input.month)
  let comparison = ""
  if (input.previousCount === 0) {
    comparison = `Pas de lignes en ${prevName}: la comparaison commencera avec ce mois-là.`
  } else if (input.inCents > 0 && input.prevIn > 0 && input.balanceCents >= 0 && input.prevBalance >= 0) {
    const nowRate = input.balanceCents / input.inCents
    const prevRate = input.prevBalance / input.prevIn
    comparison =
      Math.abs(nowRate - prevRate) >= 0.03
        ? `Soit ${formatPercent(nowRate)} des entrées. En ${prevName}, il restait ${formatPercent(prevRate)}.`
        : `Soit ${formatPercent(nowRate)} des entrées, proche de ${prevName} (${formatPercent(prevRate)}).`
  } else if (input.previousCount > 0) {
    comparison = `En ${prevName}, le solde était ${formatCents(input.prevBalance)}.`
  }

  if (input.balanceCents < 0) {
    return {
      headline: "Il manque",
      support: `Sorties ${formatCents(input.outCents)}. Entrées ${formatCents(input.inCents)}.`,
      comparison,
    }
  }

  if (input.balanceCents === 0) {
    return {
      headline: "Les deux colonnes s'annulent",
      support: `Entrées ${formatCents(input.inCents)}. Sorties ${formatCents(input.outCents)}.`,
      comparison,
    }
  }

  return {
    headline: "Il reste",
    support: `Entrées ${formatCents(input.inCents)}. Sorties ${formatCents(input.outCents)}.`,
    comparison,
  }
}

function buildProposals(input: {
  book: BookId
  month: string
  prevMonth: string
  current: Entry[]
  previous: Entry[]
  decisions: Decision[]
  inCents: number
  outCents: number
  balanceCents: number
  prevIn: number
  outNow: Map<string, number>
  outPrev: Map<string, number>
}): Proposal[] {
  const decreases = decreaseProposals(input)
  const increase = increaseProposal(input)
  const improve = improveProposal(input)
  const proposals = [...decreases]
  if (increase) proposals.push(increase)
  if (improve) proposals.push(improve)

  for (const decision of input.decisions) {
    if (decision.book !== input.book || decision.month !== input.month) continue
    const already = proposals.some(
      (proposal) =>
        proposal.category === decision.category && proposal.direction === decision.direction,
    )
    if (already) continue
    proposals.push(orphanDecision(decision, input))
  }
  return proposals
}

function decreaseProposals(input: {
  book: BookId
  month: string
  prevMonth: string
  current: Entry[]
  decisions: Decision[]
  outCents: number
  outNow: Map<string, number>
  outPrev: Map<string, number>
}): Proposal[] {
  const candidates: { gap: number; proposal: Proposal }[] = []
  const prevName = inMonth(input.prevMonth, input.month)

  for (const category of DISCRETIONARY[input.book]) {
    const currentCents = input.outNow.get(category) ?? 0
    const prevCents = input.outPrev.get(category) ?? 0
    if (currentCents < MIN_DELTA) continue
    const growth = prevCents > 0 ? (currentCents - prevCents) / prevCents : null
    const share = input.outCents > 0 ? currentCents / input.outCents : 0
    const grew =
      (growth !== null && growth >= MIN_GROWTH && currentCents - prevCents >= MIN_DELTA) ||
      (share >= 0.25 && growth !== null && growth >= 0.08 && currentCents - prevCents >= MIN_DELTA) ||
      (prevCents === 0 && currentCents >= 30000 && share >= 0.12)
    if (!grew) continue

    const target = prevCents > 0 && prevCents < currentCents ? prevCents : floorToStep(currentCents * 0.85)
    const gap = currentCents - target
    if (gap < 4000) continue

    const lines = input.current.filter(
      (entry) => entry.kind === "out" && entry.category === category,
    )
    const decision = findDecision(input.decisions, input.book, input.month, category, "down")
    const kept = retentionSentence(decision, currentCents)
    const against =
      prevCents > 0
        ? `contre ${formatCents(prevCents)} en ${prevName}`
        : `rien n'était saisi en ${prevName}`
    const method =
      prevCents > 0 && prevCents < currentCents
        ? "Cible = montant du même poste le mois précédent."
        : "Cible = 85 % du mois en cours, arrondie à 10 CHF vers le bas."

    candidates.push({
      gap,
      proposal: {
        id: `${input.book}:${input.month}:down:${category}`,
        heading: `Baisser ${withArticle(category)}`,
        detail: [
          kept,
          `En ${inMonth(input.month, input.month)}, ${withArticle(category)} ${agrees(category)} ${formatCents(currentCents)}, ${against}.`,
          `C'est ${formatPercent(share)} des sorties.`,
          `La cible proposée est ${formatCents(target)}.`,
        ]
          .filter(Boolean)
          .join(" "),
        method,
        category,
        direction: "down",
        targetCents: target,
        retained: Boolean(decision),
        evidence: evidenceOf(lines),
      },
    })
  }

  return candidates
    .sort((a, b) => b.gap - a.gap)
    .slice(0, 2)
    .map((candidate) => candidate.proposal)
}

function increaseProposal(input: {
  book: BookId
  month: string
  current: Entry[]
  decisions: Decision[]
  inCents: number
  outCents: number
  balanceCents: number
  prevIn: number
  outNow: Map<string, number>
}): Proposal | null {
  if (input.book === "foyer") return savingsIncrease(input)
  return reserveIncrease(input)
}

function savingsIncrease(input: {
  book: BookId
  month: string
  current: Entry[]
  decisions: Decision[]
  inCents: number
  balanceCents: number
}): Proposal | null {
  if (input.inCents <= 0 || input.balanceCents < 10000) return null
  const saved = input.current
    .filter((entry) => entry.kind === "out" && entry.category === "Épargne")
    .reduce((total, entry) => total + entry.cents, 0)
  const repere = Math.round(input.inCents * 0.1)
  const gap = repere - saved
  if (gap < 5000) return null
  const rise = floorToStep(Math.min(gap, input.balanceCents))
  if (rise < 5000) return null
  const target = saved + rise
  const decision = findDecision(input.decisions, input.book, input.month, "Épargne", "up")
  const kept = retentionSentence(decision, saved)
  const lines = input.current.filter((entry) => entry.category === "Épargne")
  return {
    id: `${input.book}:${input.month}:up:Épargne`,
    heading: "Augmenter l'épargne",
    detail: [
      kept,
      `L'épargne du mois est ${formatCents(saved)}, soit ${formatPercent(saved / input.inCents)} des entrées.`,
      `Le repère de l'outil est 10 %, donc ${formatCents(repere)}.`,
      `Le solde couvre la hausse. La cible, arrondie à 10 CHF vers le bas, est ${formatCents(target)}.`,
    ]
      .filter(Boolean)
      .join(" "),
    method: "Hausse = min(10 % des entrées − épargne actuelle, solde), arrondie à 10 CHF vers le bas.",
    category: "Épargne",
    direction: "up",
    targetCents: target,
    retained: Boolean(decision),
    evidence: evidenceOf(lines),
  }
}

function reserveIncrease(input: {
  book: BookId
  month: string
  decisions: Decision[]
  inCents: number
  outCents: number
  balanceCents: number
}): Proposal | null {
  if (input.inCents <= 0 || input.balanceCents < 40000) return null
  if (input.balanceCents / input.inCents < 0.12) return null
  const target = floorToStep(input.balanceCents * 0.3)
  if (target < 10000 || target > input.balanceCents) return null
  const decision = findDecision(input.decisions, input.book, input.month, "Réserve", "up")
  const kept = retentionSentence(decision, 0, true)
  return {
    id: `${input.book}:${input.month}:up:Réserve`,
    heading: "Mettre une réserve de côté",
    detail: [
      kept,
      `Le mois laisse ${formatCents(input.balanceCents)}, soit ${formatPercent(input.balanceCents / input.inCents)} des entrées.`,
      `Le repère de l'outil est 30 % de ce solde: ${formatCents(target)}.`,
      `Ce n'est pas une ligne du livre, seulement une somme à ne pas redépenser.`,
      `Un mois de sorties coûte ${formatCents(input.outCents)}: la réserve n'en couvre qu'une part.`,
    ]
      .filter(Boolean)
      .join(" "),
    method: "Montant = 30 % du solde, arrondi à 10 CHF vers le bas, sans dépasser le solde.",
    category: "Réserve",
    direction: "up",
    targetCents: target,
    virtual: true,
    retained: Boolean(decision),
    evidence: [],
  }
}

function improveProposal(input: {
  book: BookId
  month: string
  prevMonth: string
  current: Entry[]
  previous: Entry[]
  inCents: number
  outCents: number
  outNow: Map<string, number>
}): Proposal | null {
  return (
    missingLine(input) ??
    concentration(input) ??
    drawer(input) ??
    smallRepeats(input)
  )
}

function missingLine(input: {
  month: string
  prevMonth: string
  current: Entry[]
  previous: Entry[]
}): Proposal | null {
  const seen = new Set(
    input.current
      .filter((entry) => EXPECTED_CATEGORIES.has(entry.category))
      .map((entry) => norm(entry.label)),
  )
  const missing = input.previous.filter(
    (entry) => EXPECTED_CATEGORIES.has(entry.category) && !seen.has(norm(entry.label)),
  )
  if (missing.length === 0) return null
  const line = missing.slice().sort((a, b) => b.cents - a.cents)[0]
  const prevName = inMonth(input.prevMonth, input.month)
  return {
    id: `${input.month}:missing:${line.id}`,
    heading: "Vérifier une ligne absente",
    detail: `En ${prevName}, « ${line.label} » (${formatCents(line.cents)}, ${line.category}) est dans le livre. Elle n'y est pas en ${inMonth(input.month, input.month)}. Ce peut être un oubli de saisie.`,
    method: "Repère = libellé d'un poste fixe (loyer, salaires, assurances, charges sociales) présent le mois précédent et absent celui-ci.",
    retained: false,
    evidence: evidenceOf([line]),
  }
}

function concentration(input: {
  book: BookId
  month: string
  current: Entry[]
  inCents: number
}): Proposal | null {
  if (input.inCents <= 0) return null
  const incomes = input.current.filter((entry) => entry.kind === "in")
  if (incomes.length < 2) return null
  const grouped = new Map<string, Entry[]>()
  for (const entry of incomes) {
    if (entry.category === "Salaire" || entry.category === "Aides") continue
    const key = norm(entry.label)
    const list = grouped.get(key) ?? []
    list.push(entry)
    grouped.set(key, list)
  }
  let best: { entries: Entry[]; cents: number } | null = null
  for (const entries of grouped.values()) {
    const cents = entries.reduce((total, entry) => total + entry.cents, 0)
    if (!best || cents > best.cents) best = { entries, cents }
  }
  if (!best || best.cents / input.inCents < 0.4 || best.cents < 100000) return null
  const label = best.entries[0].label
  return {
    id: `${input.book}:${input.month}:mix:${norm(label)}`,
    heading: "Une ligne pèse une grande part des entrées",
    detail: `« ${label} » représente ${formatCents(best.cents)}, soit ${formatPercent(best.cents / input.inCents)} des entrées de ${inMonth(input.month, input.month)}. Une seule écriture tient une large part du mois. Aucune baisse n'est proposée: c'est un risque de calendrier, pas un poste à couper.`,
    method: "Repère = une entrée, hors salaire et aides, qui atteint au moins 40 % des entrées du mois.",
    retained: false,
    evidence: evidenceOf(best.entries),
  }
}

function drawer(input: {
  month: string
  current: Entry[]
  outCents: number
  outNow: Map<string, number>
}): Proposal | null {
  const cents = input.outNow.get("Autres sorties") ?? 0
  if (input.outCents <= 0 || cents / input.outCents < 0.08) return null
  const lines = input.current.filter(
    (entry) => entry.kind === "out" && entry.category === "Autres sorties",
  )
  return {
    id: `${input.month}:drawer`,
    heading: "Ranger les autres sorties",
    detail: `Autres sorties regroupe ${formatCents(cents)}, soit ${formatPercent(cents / input.outCents)} des sorties. Tant que ce poste reste un tiroir, les baisses proposées sont moins sûres.`,
    method: "Repère = part du poste Autres sorties d'au moins 8 % des sorties du mois.",
    category: "Autres sorties",
    retained: false,
    evidence: evidenceOf(lines),
  }
}

function smallRepeats(input: { book: BookId; month: string; current: Entry[] }): Proposal | null {
  const categories = input.book === "foyer" ? ["Abonnements"] : ["Outils", "Abonnements"]
  const lines = input.current.filter(
    (entry) => entry.kind === "out" && categories.includes(entry.category) && entry.cents <= SMALL_LINE,
  )
  if (lines.length < 2) return null
  const total = lines.reduce((sumCents, entry) => sumCents + entry.cents, 0)
  if (lines.length < 3 && total < 6000) return null
  const names = lines.map((entry) => entry.label).join(", ")
  return {
    id: `${input.book}:${input.month}:small`,
    heading: "Revoir les petits prélèvements",
    detail: `${lines.length} lignes font 80.00 CHF ou moins chacune: ${names}. Le total est ${formatCents(total)}. Aucune n'est grosse. Le total mérite une revue seulement si certaines ne servent plus.`,
    method: "Somme des sorties d'abonnements ou d'outils inférieures ou égales à 80 CHF.",
    retained: false,
    evidence: evidenceOf(lines),
  }
}

function orphanDecision(
  decision: Decision,
  input: { current: Entry[]; month: string },
): Proposal {
  const lines = input.current.filter((entry) => entry.category === decision.category)
  const actual = lines.reduce((total, entry) => total + entry.cents, 0)
  const virtual = decision.category === "Réserve"
  return {
    id: `${decision.book}:${decision.month}:kept:${decision.category}:${decision.direction}`,
    heading: `Cible retenue, ${withArticle(decision.category)}`,
    detail: retentionSentence(decision, actual, virtual),
    method: "Cette cible ne ressort plus des règles du mois. Elle reste affichée parce que vous l'avez retenue.",
    category: decision.category,
    direction: decision.direction,
    targetCents: decision.targetCents,
    virtual,
    retained: true,
    evidence: evidenceOf(lines),
  }
}
