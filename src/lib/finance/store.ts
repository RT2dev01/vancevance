import { create } from "zustand"
import { persist } from "zustand/middleware"
import type { BookId, BookSnapshot, Budget, Decision, Entry, Recurring } from "./types.ts"

type Draft = Omit<Entry, "id" | "book">

type Store = BookSnapshot & {
  notice: string
  setBook: (book: BookId) => void
  setMonth: (month: string) => void
  setCompanyName: (name: string) => void
  addEntry: (draft: Draft) => string
  updateEntry: (id: string, draft: Draft) => void
  removeEntry: (id: string) => void
  retain: (input: { category: string; direction: "up" | "down"; targetCents: number }) => void
  forget: (category: string, direction: "up" | "down") => void
  clearBook: () => void
  clearNotice: () => void
  setBudget: (category: string, targetCents: number) => void
  removeBudget: (category: string) => void
  addRecurring: (input: Omit<Recurring, "id" | "book" | "active">) => string
  updateRecurring: (id: string, patch: Partial<Omit<Recurring, "id" | "book">>) => void
  removeRecurring: (id: string) => void
  generateRecurringEntries: () => void
}

export const initialBook: BookSnapshot = {
  book: "atelier",
  month: "2026-12",
  companyName: "",
  entries: [],
  decisions: [],
  budgets: [],
  recurrings: [],
}

const STORAGE_KEY = "tenue-livre"

function monthAdd(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number)
  const d = new Date(Date.UTC(y, m - 1 + delta, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`
}

function isMonthInRange(month: string, start: string, end?: string): boolean {
  if (month < start) return false
  if (end && month > end) return false
  return true
}

function dateForMonth(month: string, day: number): string {
  const [y, m] = month.split("-").map(Number)
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const safe = Math.min(Math.max(1, day), last)
  return `${month}-${String(safe).padStart(2, "0")}`
}

function ensureArrays(state: Partial<BookSnapshot>): BookSnapshot {
  return {
    book: state.book ?? initialBook.book,
    month: state.month ?? initialBook.month,
    companyName: state.companyName ?? "",
    entries: state.entries ?? [],
    decisions: state.decisions ?? [],
    budgets: state.budgets ?? [],
    recurrings: state.recurrings ?? [],
  }
}

export const useBook = create<Store>()(
  persist(
    (set, get) => ({
      ...initialBook,
      notice: "",
      setBook: (book) => set({ book, notice: "" }),
      setMonth: (month) => set({ month }),
      setCompanyName: (companyName) => set({ companyName }),
      addEntry: (draft) => {
        const book = get().book
        const entry: Entry = { ...draft, id: crypto.randomUUID(), book }
        set((state) => ({
          entries: [entry, ...state.entries],
          month: draft.date.slice(0, 7),
          notice: `Ligne ajoutée: ${draft.label}.`,
        }))
        return entry.id
      },
      updateEntry: (id, draft) => {
        set((state) => ({
          entries: state.entries.map((entry) => (entry.id === id ? { ...entry, ...draft } : entry)),
          month: draft.date.slice(0, 7),
          notice: `Ligne mise à jour: ${draft.label}.`,
        }))
      },
      removeEntry: (id) => {
        const current = get().entries.find((entry) => entry.id === id)
        set((state) => ({
          entries: state.entries.filter((entry) => entry.id !== id),
          notice: current ? `Ligne supprimée: ${current.label}.` : "Ligne supprimée.",
        }))
      },
      retain: ({ category, direction, targetCents }) => {
        const book = get().book
        const month = get().month
        const decision: Decision = {
          id: `${book}:${month}:${direction}:${category}`,
          book,
          month,
          category,
          direction,
          targetCents,
        }
        set((state) => ({
          decisions: [
            ...state.decisions.filter(
              (item) =>
                !(
                  item.book === book &&
                  item.month === month &&
                  item.category === category &&
                  item.direction === direction
                ),
            ),
            decision,
          ],
          notice: `Cible retenue pour ${category}.`,
        }))
      },
      forget: (category, direction) => {
        const book = get().book
        const month = get().month
        set((state) => ({
          decisions: state.decisions.filter(
            (item) =>
              !(
                item.book === book &&
                item.month === month &&
                item.category === category &&
                item.direction === direction
              ),
          ),
          notice: `Cible retirée pour ${category}.`,
        }))
      },
      clearBook: () => {
        const book = get().book
        set((state) => ({
          entries: state.entries.filter((entry) => entry.book !== book),
          decisions: state.decisions.filter((decision) => decision.book !== book),
          budgets: (state.budgets ?? []).filter((b) => b.book !== book),
          recurrings: (state.recurrings ?? []).filter((r) => r.book !== book),
          notice: "Livre vidé sur cet appareil.",
        }))
      },
      clearNotice: () => set({ notice: "" }),

      setBudget: (category, targetCents) => {
        const book = get().book
        set((state) => {
          const budgets = state.budgets ?? []
          const existing = budgets.find((b) => b.book === book && b.category === category)
          const next = existing
            ? budgets.map((b) =>
                b.book === book && b.category === category ? { ...b, targetCents } : b,
              )
            : [
                ...budgets,
                { id: crypto.randomUUID(), book, category, targetCents },
              ]
          return { budgets: next, notice: `Budget défini pour ${category}.` }
        })
      },

      removeBudget: (category) => {
        const book = get().book
        set((state) => ({
          budgets: (state.budgets ?? []).filter((b) => !(b.book === book && b.category === category)),
          notice: `Budget retiré pour ${category}.`,
        }))
      },

      addRecurring: (input) => {
        const book = get().book
        const rec: Recurring = { ...input, id: crypto.randomUUID(), book, active: true }
        set((state) => ({
          recurrings: [...(state.recurrings ?? []), rec],
        }))
        get().generateRecurringEntries()
        set({ notice: `Ordre permanent créé: ${input.label}.` })
        return rec.id
      },

      updateRecurring: (id, patch) => {
        set((state) => ({
          recurrings: (state.recurrings ?? []).map((r) => (r.id === id ? { ...r, ...patch } : r)),
        }))
        get().generateRecurringEntries()
        set({ notice: "Ordre permanent mis à jour." })
      },

      removeRecurring: (id) => {
        set((state) => ({
          recurrings: (state.recurrings ?? []).filter((r) => r.id !== id),
          entries: state.entries.filter((e) => e.recurringId !== id),
          notice: "Ordre permanent supprimé (lignes générées retirées).",
        }))
      },

      generateRecurringEntries: () => {
        const state = get()
        const recurrings = state.recurrings ?? []
        const entries = state.entries ?? []
        const book = state.book
        const active = recurrings.filter((r) => r.book === book && r.active)
        const existingKeys = new Set(
          entries
            .filter((e) => e.recurringId)
            .map((e) => `${e.recurringId}:${e.date.slice(0, 7)}`),
        )

        const toAdd: Entry[] = []
        const horizon = 18

        for (const rec of active) {
          let month = rec.startMonth
          for (let i = 0; i < horizon; i++) {
            if (!isMonthInRange(month, rec.startMonth, rec.endMonth)) break
            const key = `${rec.id}:${month}`
            if (!existingKeys.has(key)) {
              toAdd.push({
                id: crypto.randomUUID(),
                book: rec.book,
                date: dateForMonth(month, rec.dayOfMonth),
                label: rec.label,
                category: rec.category,
                kind: rec.kind,
                cents: rec.cents,
                recurringId: rec.id,
              })
            }
            month = monthAdd(month, 1)
            if (rec.endMonth && month > rec.endMonth) break
          }
        }

        if (toAdd.length > 0) {
          set((s) => ({ entries: [...toAdd, ...(s.entries ?? [])] }))
        }
      },
    }),
    {
      name: STORAGE_KEY,
      partialize: (state) => ({
        book: state.book,
        month: state.month,
        companyName: state.companyName ?? "",
        entries: state.entries,
        decisions: state.decisions,
        budgets: state.budgets ?? [],
        recurrings: state.recurrings ?? [],
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          const fixed = ensureArrays(state)
          Object.assign(state, fixed)
        }
      },
    },
  ),
)

if (typeof window !== "undefined") {
  try {
    window.sessionStorage.removeItem("tenue-session")
  } catch {
    // Navigateur privé.
  }
}
