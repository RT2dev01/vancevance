import { create } from "zustand"
import { persist } from "zustand/middleware"
import type { BookId, BookSnapshot, Decision, Entry } from "./types.ts"

type Draft = Omit<Entry, "id" | "book">

type Store = BookSnapshot & {
  notice: string
  setBook: (book: BookId) => void
  setMonth: (month: string) => void
  addEntry: (draft: Draft) => string
  updateEntry: (id: string, draft: Draft) => void
  removeEntry: (id: string) => void
  retain: (input: { category: string; direction: "up" | "down"; targetCents: number }) => void
  forget: (category: string, direction: "up" | "down") => void
  clearBook: () => void
  clearNotice: () => void
}

export const initialBook: BookSnapshot = {
  book: "atelier",
  month: "2026-12",
  entries: [],
  decisions: [],
}

const STORAGE_KEY = "tenue-livre"

export const useBook = create<Store>()(
  persist(
    (set, get) => ({
      ...initialBook,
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
          notice: "Livre vidé sur cet appareil.",
        }))
      },
      clearNotice: () => set({ notice: "" }),
    }),
    {
      name: STORAGE_KEY,
      partialize: (state) => ({
        book: state.book,
        month: state.month,
        entries: state.entries,
        decisions: state.decisions,
      }),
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
