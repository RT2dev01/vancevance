import { create } from "zustand"
import { persist } from "zustand/middleware"
import type { BookMode, ThemeId } from "./theme"

export type TabId = "accueil" | "livre" | "vue" | "regles" | "export"

type UiState = {
  theme: ThemeId
  bookMode: BookMode
  tab: TabId
  setTheme: (theme: ThemeId) => void
  setBookMode: (mode: BookMode) => void
  setTab: (tab: TabId) => void
}

export const useUi = create<UiState>()(
  persist(
    (set) => ({
      theme: "papier",
      bookMode: "both",
      tab: "accueil",
      setTheme: (theme) => set({ theme }),
      setBookMode: (bookMode) => set({ bookMode }),
      setTab: (tab) => set({ tab }),
    }),
    {
      name: "tenue-ui",
      partialize: (s) => ({
        theme: s.theme,
        bookMode: s.bookMode,
      }),
    },
  ),
)
