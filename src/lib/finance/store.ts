import { create } from "zustand"
import { persist } from "zustand/middleware"
import { sampleEntries } from "./sample.ts"
import type { BookId, Decision, Entry } from "./types.ts"

type Draft = Omit<Entry, "id" | "book">

type Persisted = {
  book: BookId
  month: string
  entries: Entry[]
  decisions: Decision[]
  bannerOff: Record<BookId, boolean>
}

type Store = Persisted & {
  notice: string
  setBook: (book: BookId) => void
  setMonth: (month: string) => void
  addEntry: (draft: Draft) => string
  updateEntry: (id: string, draft: Draft) => void
  removeEntry: (id: string) => void
  retain: (input: { category: string; direction: "up" | "down"; targetCents: number }) => void
  forget: (category: string, direction: "up" | "down") => void
  clearBook: () => void
  restoreSample: () => void
  dismissBanner: () => void
  clearNotice: () => void
}

const initial: Persisted = {
  book: "atelier",
  month: "2026-12",
  entries: sampleEntries,
  decisions: [],
  bannerOff: { foyer: false, atelier: false },
}

export const useBook = create<Store>()(
  persist(
    (set, get) => ({
      ...initial,
      notice: "",
      setBook: (book) => set({ book, notice: "" }),
      setMonth: (month) => set({ month }),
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
          entries: state.entries.map((entry) =>
            entry.id === id ? { ...entry, ...draft } : entry,
          ),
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
          bannerOff: { ...state.bannerOff, [book]: true },
          notice: "Livre vidé.",
        }))
      },
      restoreSample: () => {
        const book = get().book
        const fresh = sampleEntries.filter((entry) => entry.book === book)
        set((state) => ({
          entries: [...state.entries.filter((entry) => entry.book !== book), ...fresh],
          decisions: state.decisions.filter((decision) => decision.book !== book),
          bannerOff: { ...state.bannerOff, [book]: false },
          month: "2026-12",
          notice: "Exemple rechargé.",
        }))
      },
      dismissBanner: () => {
        const book = get().book
        set((state) => ({
          bannerOff: { ...state.bannerOff, [book]: true },
        }))
      },
      clearNotice: () => set({ notice: "" }),
    }),
    {
      name: "tenue-livre",
      skipHydration: true,
      version: 1,
      partialize: (state): Persisted => ({
        book: state.book,
        month: state.month,
        entries: state.entries,
        decisions: state.decisions,
        bannerOff: state.bannerOff,
      }),
    },
  ),
)

export function bookOrigin(entries: Entry[], book: BookId): "empty" | "sample" | "mixed" | "own" {
  const rows = entries.filter((entry) => entry.book === book)
  if (rows.length === 0) return "empty"
  const sampleIds = new Set(
    sampleEntries.filter((entry) => entry.book === book).map((entry) => entry.id),
  )
  const sampleCount = rows.filter((entry) => sampleIds.has(entry.id)).length
  if (sampleCount === 0) return "own"
  if (sampleCount === rows.length && rows.length === sampleIds.size) return "sample"
  return "mixed"
}
