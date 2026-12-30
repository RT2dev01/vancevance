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
  entries: Entry[]
  decisions: Decision[]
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
