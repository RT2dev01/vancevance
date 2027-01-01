import type { BookSnapshot } from "./types.ts"

const BACKUP_VERSION = 1 as const

export type TenueBackup = {
  version: typeof BACKUP_VERSION
  exportedAt: string
  snapshot: Pick<
    BookSnapshot,
    "entries" | "decisions" | "budgets" | "recurrings" | "book" | "month" | "companyName"
  >
}

export function buildBackup(state: BookSnapshot): TenueBackup {
  return {
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    snapshot: {
      book: state.book,
      month: state.month,
      companyName: state.companyName ?? "",
      entries: state.entries ?? [],
      decisions: state.decisions ?? [],
      budgets: state.budgets ?? [],
      recurrings: state.recurrings ?? [],
    },
  }
}

export function downloadBackup(state: BookSnapshot): void {
  const payload = buildBackup(state)
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `cockpit-backup-${payload.exportedAt.slice(0, 10)}.json`
  a.rel = "noopener"
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function parseBackup(raw: string): TenueBackup {
  const data = JSON.parse(raw) as TenueBackup
  if (!data || data.version !== 1 || !data.snapshot) {
    throw new Error("Fichier de sauvegarde non reconnu.")
  }
  if (!Array.isArray(data.snapshot.entries)) {
    throw new Error("Sauvegarde invalide: entrées manquantes.")
  }
  return {
    version: 1,
    exportedAt: data.exportedAt ?? new Date().toISOString(),
    snapshot: {
      book: data.snapshot.book ?? "atelier",
      month: data.snapshot.month ?? new Date().toISOString().slice(0, 7),
      companyName: data.snapshot.companyName ?? "",
      entries: data.snapshot.entries ?? [],
      decisions: data.snapshot.decisions ?? [],
      budgets: data.snapshot.budgets ?? [],
      recurrings: data.snapshot.recurrings ?? [],
    },
  }
}
