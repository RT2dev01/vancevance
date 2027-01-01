import { useUi, type TabId } from "@/lib/ui/store"

const TABS: { id: TabId; label: string }[] = [
  { id: "accueil", label: "Accueil" },
  { id: "livre", label: "Livre" },
  { id: "vue", label: "Vue" },
  { id: "regles", label: "Règles" },
  { id: "export", label: "Export" },
]

export function AppNav() {
  const tab = useUi((s) => s.tab)
  const setTab = useUi((s) => s.setTab)

  return (
    <nav
      className="sticky bottom-0 z-20 border-t border-line bg-paper/95 backdrop-blur-sm"
      aria-label="Navigation principale"
    >
      <div className="mx-auto flex max-w-4xl items-stretch justify-between gap-1 px-2 py-2 sm:px-4">
        {TABS.map((t) => {
          const active = tab === t.id
          return (
            <button
              key={t.id}
              type="button"
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "min-h-11 flex-1 rounded-full bg-ink px-2 text-xs font-medium text-sheet sm:text-sm"
                  : "min-h-11 flex-1 rounded-full px-2 text-xs text-muted sm:text-sm"
              }
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
