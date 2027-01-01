import { BOOKS } from "./catalog.ts"
import type { BookId } from "./types.ts"

/** Libellé affiché du livre (nom d'entreprise si renseigné). */
export function bookDisplayName(book: BookId, companyName?: string): string {
  if (book === "atelier") {
    const name = companyName?.trim()
    if (name) return name
  }
  return BOOKS[book].label
}
