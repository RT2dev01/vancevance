export type BookId = "foyer" | "atelier"
export type Kind = "in" | "out"

export type Entry = {
  id: string
  book: BookId
  date: string
  label: string
  category: string
  kind: Kind
  cents: number
  recurringId?: string
}

export type Budget = {
  id: string
  book: BookId
  category: string
  targetCents: number
}

export type Recurring = {
  id: string
  book: BookId
  label: string
  category: string
  kind: Kind
  cents: number
  dayOfMonth: number
  startMonth: string
  endMonth?: string
  active: boolean
}

export type Decision = {
  id: string
  book: BookId
  month: string
  category: string
  direction: "up" | "down"
  targetCents: number
}

export type BookSnapshot = {
  book: BookId
  month: string
  /** Nom de l'entreprise (livre atelier uniquement). */
  companyName: string
  entries: Entry[]
  decisions: Decision[]
  budgets: Budget[]
  recurrings: Recurring[]
}

export type Evidence = {
  id: string
  date: string
  label: string
  cents: number
  kind: Kind
}

export type Proposal = {
  id: string
  heading: string
  detail: string
  method: string
  category?: string
  direction?: "up" | "down"
  targetCents?: number
  virtual?: boolean
  retained: boolean
  evidence: Evidence[]
}

export type Poste = {
  category: string
  kind: Kind
  cents: number
  prevCents: number
  share: number
}

export type Analysis = {
  month: string
  prevMonth: string
  count: number
  inCents: number
  outCents: number
  balanceCents: number
  headline: string
  support: string
  comparison: string
  postes: Poste[]
  proposals: Proposal[]
}
